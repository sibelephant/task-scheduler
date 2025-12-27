import { Processor, Process, OnQueueFailed } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NOTIFICATION_QUEUE } from './queue.module';
import { NotificationJobData } from './notification.producer';
import { ProviderFactory } from '../providers/provider.factory';
import { Notification } from '../notifications/entities/notification.entity';
import { DeliveryLog } from '../notifications/entities/delivery-log.entity';
import {
    NotificationStatus,
    DeliveryStatus,
} from '../notifications/types/notification.types';

@Processor(NOTIFICATION_QUEUE)
export class NotificationProcessor {
    private readonly logger = new Logger(NotificationProcessor.name);

    constructor(
        private readonly providerFactory: ProviderFactory,
        @InjectRepository(Notification)
        private readonly notificationRepo: Repository<Notification>,
        @InjectRepository(DeliveryLog)
        private readonly deliveryLogRepo: Repository<DeliveryLog>,
    ) { }

    @Process('send-notification')
    async handleNotification(job: Job<NotificationJobData>) {
        const { notificationId, channel, payload, userId } = job.data;

        this.logger.log(
            `Processing notification ${notificationId} via ${channel} for user ${userId}`,
        );

        // Update notification status to processing
        await this.notificationRepo.update(notificationId, {
            status: NotificationStatus.PROCESSING,
            retryCount: job.attemptsMade,
        });

        try {
            // Get the appropriate provider for the channel
            const provider = this.providerFactory.getProvider(channel);

            // Attempt delivery
            const result = await provider.send(payload);

            // Log the delivery attempt
            const deliveryLog = this.deliveryLogRepo.create({
                notificationId,
                provider: result.provider,
                status: result.success ? DeliveryStatus.SUCCESS : DeliveryStatus.FAILED,
                messageId: result.messageId,
                errorMessage: result.error,
                attemptNumber: job.attemptsMade + 1,
                metadata: {
                    channel,
                    jobId: job.id,
                },
            });

            await this.deliveryLogRepo.save(deliveryLog);

            if (result.success) {
                // Update notification as delivered
                await this.notificationRepo.update(notificationId, {
                    status: NotificationStatus.DELIVERED,
                    deliveredAt: new Date(),
                });

                this.logger.log(
                    `Notification ${notificationId} delivered successfully via ${result.provider}`,
                );

                return result;
            } else {
                // Throw error to trigger retry
                throw new Error(result.error || 'Delivery failed');
            }
        } catch (error) {
            this.logger.error(
                `Failed to process notification ${notificationId}:`,
                error.message,
            );

            // Log the failed attempt
            const deliveryLog = this.deliveryLogRepo.create({
                notificationId,
                provider: channel,
                status: DeliveryStatus.FAILED,
                errorMessage: error.message,
                attemptNumber: job.attemptsMade + 1,
                metadata: {
                    channel,
                    jobId: job.id,
                },
            });

            await this.deliveryLogRepo.save(deliveryLog);

            throw error; // Re-throw to trigger Bull's retry mechanism
        }
    }

    @OnQueueFailed()
    async handleFailedJob(job: Job<NotificationJobData>, error: Error) {
        const { notificationId } = job.data;

        this.logger.error(
            `Job ${job.id} for notification ${notificationId} failed after ${job.attemptsMade} attempts: ${error.message}`,
        );

        // Check if this was the final attempt
        if (job.attemptsMade >= (job.opts.attempts || 3)) {
            // Mark notification as permanently failed
            await this.notificationRepo.update(notificationId, {
                status: NotificationStatus.FAILED,
            });

            this.logger.error(
                `Notification ${notificationId} permanently failed after all retries`,
            );
        }
    }
}
