import { Injectable, Logger } from '@nestjs/common';
import { NotificationProvider } from './provider.interface';
import {
    DeliveryChannel,
    NotificationPayload,
    DeliveryResult,
} from '../notifications/types/notification.types';

@Injectable()
export class PushProvider implements NotificationProvider {
    private readonly logger = new Logger(PushProvider.name);

    constructor() {
        this.logger.warn(
            'Push provider running in mock mode - integrate Firebase for production',
        );
    }

    async send(payload: NotificationPayload): Promise<DeliveryResult> {
        // Mock implementation - replace with Firebase Admin SDK for production
        this.logger.log(`[MOCK] Push notification would be sent to ${payload.to}`);
        this.logger.debug(`[MOCK] Title: ${payload.subject}`);
        this.logger.debug(`[MOCK] Body: ${payload.body}`);

        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 100));

        return {
            success: true,
            messageId: `mock-push-${Date.now()}`,
            provider: this.getName(),
        };
    }

    getChannel(): DeliveryChannel {
        return DeliveryChannel.PUSH;
    }

    getName(): string {
        return 'firebase';
    }

    isAvailable(): boolean {
        return true;
    }
}
