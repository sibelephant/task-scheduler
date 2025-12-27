import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as sgMail from '@sendgrid/mail';
import { NotificationProvider } from './provider.interface';
import {
    DeliveryChannel,
    NotificationPayload,
    DeliveryResult,
} from '../notifications/types/notification.types';

@Injectable()
export class EmailProvider implements NotificationProvider {
    private readonly logger = new Logger(EmailProvider.name);
    private readonly fromEmail: string;
    private readonly isConfigured: boolean;

    constructor(private readonly configService: ConfigService) {
        const apiKey = this.configService.get<string>('SENDGRID_API_KEY');
        this.fromEmail = this.configService.get<string>('SENDGRID_FROM_EMAIL')!;

        // Check if we have real credentials (not mock)
        this.isConfigured = !!apiKey && !apiKey.startsWith('mock');

        if (this.isConfigured) {
            sgMail.setApiKey(apiKey!);
            this.logger.log('SendGrid email provider initialized');
        } else {
            this.logger.warn('SendGrid not configured - using mock mode');
        }
    }

    async send(payload: NotificationPayload): Promise<DeliveryResult> {
        if (!this.isConfigured) {
            return this.mockSend(payload);
        }

        try {
            const msg = {
                to: payload.to,
                from: this.fromEmail,
                subject: payload.subject || 'Notification',
                text: payload.body,
                html: payload.body,
            };

            const response = await sgMail.send(msg);
            const messageId = response[0]?.headers?.['x-message-id'] || 'unknown';

            this.logger.log(`Email sent successfully to ${payload.to}: ${messageId}`);

            return {
                success: true,
                messageId,
                provider: this.getName(),
            };
        } catch (error) {
            this.logger.error(`Failed to send email to ${payload.to}:`, error.message);

            return {
                success: false,
                error: error.message,
                provider: this.getName(),
            };
        }
    }

    private async mockSend(payload: NotificationPayload): Promise<DeliveryResult> {
        this.logger.log(`[MOCK] Email would be sent to ${payload.to}`);
        this.logger.debug(`[MOCK] Subject: ${payload.subject}`);
        this.logger.debug(`[MOCK] Body: ${payload.body}`);

        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 100));

        return {
            success: true,
            messageId: `mock-email-${Date.now()}`,
            provider: this.getName(),
        };
    }

    getChannel(): DeliveryChannel {
        return DeliveryChannel.EMAIL;
    }

    getName(): string {
        return 'sendgrid';
    }

    isAvailable(): boolean {
        return true; // Always available due to mock fallback
    }
}
