import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { DeliveryLog } from './entities/delivery-log.entity';
import { NotificationProducer } from '../queue/notification.producer';
import {
    CreateNotificationDto,
    SendNotificationDto,
} from './dto/create-notification.dto';
import { NotificationStatus } from './types/notification.types';

@Injectable()
export class NotificationsService {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        @InjectRepository(Notification)
        private readonly notificationRepo: Repository<Notification>,
        @InjectRepository(DeliveryLog)
        private readonly deliveryLogRepo: Repository<DeliveryLog>,
        private readonly notificationProducer: NotificationProducer,
    ) { }

    async create(dto: CreateNotificationDto): Promise<Notification> {
        const notification = this.notificationRepo.create({
            userId: dto.userId,
            channel: dto.channel,
            eventType: dto.eventType,
            status: NotificationStatus.PENDING,
            payload: dto.payload,
        });

        return this.notificationRepo.save(notification);
    }

    async send(dto: SendNotificationDto) {
        // Create notification record
        const notification = this.notificationRepo.create({
            userId: dto.userId,
            channel: dto.channel,
            eventType: 'direct_send',
            status: NotificationStatus.QUEUED,
            payload: {
                to: dto.to,
                subject: dto.subject,
                body: dto.body,
            },
        });

        const savedNotification = await this.notificationRepo.save(notification);

        // Add to queue
        const jobId = await this.notificationProducer.addNotificationJob({
            notificationId: savedNotification.id,
            userId: dto.userId,
            channel: dto.channel,
            eventType: 'direct_send',
            payload: {
                to: dto.to,
                subject: dto.subject,
                body: dto.body,
            },
        });

        return {
            notificationId: savedNotification.id,
            jobId,
            status: 'queued',
        };
    }

    async findOne(id: string): Promise<Notification> {
        const notification = await this.notificationRepo.findOne({
            where: { id },
        });

        if (!notification) {
            throw new NotFoundException(`Notification ${id} not found`);
        }

        return notification;
    }

    async findByUser(userId: string): Promise<Notification[]> {
        return this.notificationRepo.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: 50,
        });
    }

    async getDeliveryLogs(notificationId: string): Promise<DeliveryLog[]> {
        // Verify notification exists
        await this.findOne(notificationId);

        return this.deliveryLogRepo.find({
            where: { notificationId },
            order: { createdAt: 'ASC' },
        });
    }

    async getStats() {
        const [totalCount, statusCounts, channelCounts] = await Promise.all([
            this.notificationRepo.count(),
            this.notificationRepo
                .createQueryBuilder('notification')
                .select('notification.status', 'status')
                .addSelect('COUNT(*)', 'count')
                .groupBy('notification.status')
                .getRawMany(),
            this.notificationRepo
                .createQueryBuilder('notification')
                .select('notification.channel', 'channel')
                .addSelect('COUNT(*)', 'count')
                .groupBy('notification.channel')
                .getRawMany(),
        ]);

        const queueStats = await this.notificationProducer.getQueueStats();

        return {
            total: totalCount,
            byStatus: statusCounts.reduce(
                (acc, { status, count }) => {
                    acc[status] = parseInt(count);
                    return acc;
                },
                {} as Record<string, number>,
            ),
            byChannel: channelCounts.reduce(
                (acc, { channel, count }) => {
                    acc[channel] = parseInt(count);
                    return acc;
                },
                {} as Record<string, number>,
            ),
            queue: queueStats,
        };
    }
}
