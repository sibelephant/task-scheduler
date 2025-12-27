import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { NOTIFICATION_QUEUE } from './queue.module';
import { DeliveryChannel } from '../notifications/types/notification.types';

export interface NotificationJobData {
    notificationId: string;
    userId: string;
    channel: DeliveryChannel;
    eventType: string;
    payload: {
        to: string;
        subject?: string;
        body: string;
        templateData?: Record<string, any>;
    };
}

@Injectable()
export class NotificationProducer {
    private readonly logger = new Logger(NotificationProducer.name);

    constructor(
        @InjectQueue(NOTIFICATION_QUEUE)
        private readonly notificationQueue: Queue<NotificationJobData>,
    ) { }

    async addNotificationJob(data: NotificationJobData): Promise<string> {
        const job = await this.notificationQueue.add('send-notification', data, {
            priority: this.getPriority(data.eventType),
        });

        this.logger.log(
            `Added notification job ${job.id} for ${data.channel} to user ${data.userId}`,
        );

        return job.id.toString();
    }

    private getPriority(eventType: string): number {
        // Lower number = higher priority
        const priorities: Record<string, number> = {
            password_reset: 1,
            account_verification: 1,
            signup: 2,
            order_confirmation: 3,
            marketing: 10,
        };

        return priorities[eventType] || 5;
    }

    async getJobStatus(jobId: string) {
        const job = await this.notificationQueue.getJob(jobId);

        if (!job) {
            return null;
        }

        const state = await job.getState();
        return {
            id: job.id,
            state,
            data: job.data,
            progress: job.progress(),
            attemptsMade: job.attemptsMade,
            failedReason: job.failedReason,
            finishedOn: job.finishedOn,
            processedOn: job.processedOn,
        };
    }

    async getQueueStats() {
        const [waiting, active, completed, failed, delayed] = await Promise.all([
            this.notificationQueue.getWaitingCount(),
            this.notificationQueue.getActiveCount(),
            this.notificationQueue.getCompletedCount(),
            this.notificationQueue.getFailedCount(),
            this.notificationQueue.getDelayedCount(),
        ]);

        return { waiting, active, completed, failed, delayed };
    }
}
