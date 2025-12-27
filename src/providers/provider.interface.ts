import {
    DeliveryChannel,
    NotificationPayload,
    DeliveryResult,
} from '../notifications/types/notification.types';

export interface NotificationProvider {
    /**
     * Send a notification through this provider
     */
    send(payload: NotificationPayload): Promise<DeliveryResult>;

    /**
     * Get the delivery channel this provider handles
     */
    getChannel(): DeliveryChannel;

    /**
     * Get the provider name (e.g., 'sendgrid', 'twilio')
     */
    getName(): string;

    /**
     * Check if the provider is available/configured
     */
    isAvailable(): boolean;
}
