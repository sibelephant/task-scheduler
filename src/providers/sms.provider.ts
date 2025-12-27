import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import { NotificationProvider } from './provider.interface';
import {
    DeliveryChannel,
    NotificationPayload,
    DeliveryResult,
} from '../notifications/types/notification.types';

@Injectable()
export class SmsProvider implements NotificationProvider {
    private readonly logger = new Logger(SmsProvider.name);
    private twilioClient: Twilio | null = null;
    private readonly fromNumber: string;
    private readonly isConfigured: boolean;

    constructor(private readonly configService: ConfigService) {
        const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
        const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
        this.fromNumber = this.configService.get<string>('TWILIO_PHONE_NUMBER')!;

        // Check if we have real credentials (not mock)
        this.isConfigured =
            !!accountSid && !!authToken && !accountSid.startsWith('mock');

        if (this.isConfigured) {
            this.twilioClient = new Twilio(accountSid, authToken);
            this.logger.log('Twilio SMS provider initialized');
        } else {
            this.logger.warn('Twilio not configured - using mock mode');
        }
    }

    async send(payload: NotificationPayload): Promise<DeliveryResult> {
        if (!this.isConfigured || !this.twilioClient) {
            return this.mockSend(payload);
        }

        try {
            const message = await this.twilioClient.messages.create({
                body: payload.body,
                from: this.fromNumber,
                to: payload.to,
            });

            this.logger.log(`SMS sent successfully to ${payload.to}: ${message.sid}`);

            return {
                success: true,
                messageId: message.sid,
                provider: this.getName(),
            };
        } catch (error) {
            this.logger.error(`Failed to send SMS to ${payload.to}:`, error.message);

            return {
                success: false,
                error: error.message,
                provider: this.getName(),
            };
        }
    }

    private async mockSend(payload: NotificationPayload): Promise<DeliveryResult> {
        this.logger.log(`[MOCK] SMS would be sent to ${payload.to}`);
        this.logger.debug(`[MOCK] Body: ${payload.body}`);

        // Simulate network delay
        await new Promise((resolve) => setTimeout(resolve, 100));

        return {
            success: true,
            messageId: `mock-sms-${Date.now()}`,
            provider: this.getName(),
        };
    }

    getChannel(): DeliveryChannel {
        return DeliveryChannel.SMS;
    }

    getName(): string {
        return 'twilio';
    }

    isAvailable(): boolean {
        return true; // Always available due to mock fallback
    }
}
