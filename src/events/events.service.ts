import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventType, EventPayload } from './event-types';
import { NotificationProducer } from '../queue/notification.producer';
import { Notification } from '../notifications/entities/notification.entity';
import {
    DeliveryChannel,
    NotificationStatus,
} from '../notifications/types/notification.types';

interface NotificationTemplate {
    subject?: string;
    body: string;
}

@Injectable()
export class EventsService {
    private readonly logger = new Logger(EventsService.name);

    constructor(
        private readonly notificationProducer: NotificationProducer,
        @InjectRepository(Notification)
        private readonly notificationRepo: Repository<Notification>,
    ) { }

    async emitEvent(eventType: EventType, payload: EventPayload) {
        this.logger.log(`Event triggered: ${eventType} for user ${payload.userId}`);

        const channels = this.getChannelsForEvent(eventType, payload);
        const template = this.getTemplateForEvent(eventType, payload);
        const results: Array<{
            notificationId?: string;
            channel: DeliveryChannel;
            jobId?: string;
            status: string;
            error?: string;
        }> = [];

        for (const channelConfig of channels) {
            try {
                // Create notification record
                const notification = this.notificationRepo.create({
                    userId: payload.userId,
                    channel: channelConfig.channel,
                    eventType: eventType,
                    status: NotificationStatus.QUEUED,
                    payload: {
                        to: channelConfig.to,
                        subject: template.subject,
                        body: template.body,
                        templateData: payload.data,
                    },
                });

                const savedNotification = await this.notificationRepo.save(notification);

                // Add to queue
                const jobId = await this.notificationProducer.addNotificationJob({
                    notificationId: savedNotification.id,
                    userId: payload.userId,
                    channel: channelConfig.channel,
                    eventType: eventType,
                    payload: {
                        to: channelConfig.to,
                        subject: template.subject,
                        body: template.body,
                        templateData: payload.data,
                    },
                });

                results.push({
                    notificationId: savedNotification.id,
                    channel: channelConfig.channel,
                    jobId,
                    status: 'queued',
                });

                this.logger.log(
                    `Queued ${channelConfig.channel} notification for event ${eventType}`,
                );
            } catch (error) {
                this.logger.error(
                    `Failed to queue notification for channel ${channelConfig.channel}:`,
                    error.message,
                );
                results.push({
                    channel: channelConfig.channel,
                    status: 'failed',
                    error: error.message,
                });
            }
        }

        return results;
    }

    private getChannelsForEvent(
        eventType: EventType,
        payload: EventPayload,
    ): Array<{ channel: DeliveryChannel; to: string }> {
        const channels: Array<{ channel: DeliveryChannel; to: string }> = [];

        // Determine which channels to use based on event type and available contact info
        switch (eventType) {
            case EventType.PASSWORD_RESET:
            case EventType.EMAIL_VERIFICATION:
            case EventType.SECURITY_ALERT:
                // Email only for security-sensitive events
                if (payload.email) {
                    channels.push({ channel: DeliveryChannel.EMAIL, to: payload.email });
                }
                break;

            case EventType.SIGNUP:
                // Email + push for signup
                if (payload.email) {
                    channels.push({ channel: DeliveryChannel.EMAIL, to: payload.email });
                }
                if (payload.deviceToken) {
                    channels.push({ channel: DeliveryChannel.PUSH, to: payload.deviceToken });
                }
                break;

            case EventType.ORDER_CONFIRMATION:
            case EventType.PAYMENT_SUCCESS:
            case EventType.PAYMENT_FAILED:
                // All available channels for transactional events
                if (payload.email) {
                    channels.push({ channel: DeliveryChannel.EMAIL, to: payload.email });
                }
                if (payload.phone) {
                    channels.push({ channel: DeliveryChannel.SMS, to: payload.phone });
                }
                if (payload.deviceToken) {
                    channels.push({ channel: DeliveryChannel.PUSH, to: payload.deviceToken });
                }
                break;

            case EventType.MARKETING:
                // Respect user preferences (simplified: just try all)
                if (payload.email) {
                    channels.push({ channel: DeliveryChannel.EMAIL, to: payload.email });
                }
                break;

            default:
                // Default to email if available
                if (payload.email) {
                    channels.push({ channel: DeliveryChannel.EMAIL, to: payload.email });
                }
        }

        return channels;
    }

    private getTemplateForEvent(
        eventType: EventType,
        payload: EventPayload,
    ): NotificationTemplate {
        const templates: Record<EventType, NotificationTemplate> = {
            [EventType.SIGNUP]: {
                subject: 'Welcome to Our Platform!',
                body: `Hi there! Welcome aboard. Your account has been created successfully.${payload.data?.name ? ` We're glad to have you, ${payload.data.name}!` : ''}`,
            },
            [EventType.PASSWORD_RESET]: {
                subject: 'Password Reset Request',
                body: `You requested a password reset. Click here to reset your password: ${payload.data?.resetLink || '[reset link]'}. If you didn't request this, please ignore this message.`,
            },
            [EventType.EMAIL_VERIFICATION]: {
                subject: 'Verify Your Email Address',
                body: `Please verify your email address by clicking this link: ${payload.data?.verifyLink || '[verification link]'}`,
            },
            [EventType.ORDER_CONFIRMATION]: {
                subject: `Order Confirmation #${payload.data?.orderId || 'N/A'}`,
                body: `Your order has been confirmed! Order ID: ${payload.data?.orderId || 'N/A'}. Total: ${payload.data?.total || '$0.00'}`,
            },
            [EventType.PAYMENT_SUCCESS]: {
                subject: 'Payment Successful',
                body: `Your payment of ${payload.data?.amount || '$0.00'} was successful. Transaction ID: ${payload.data?.transactionId || 'N/A'}`,
            },
            [EventType.PAYMENT_FAILED]: {
                subject: 'Payment Failed',
                body: `Your payment of ${payload.data?.amount || '$0.00'} failed. Please try again or contact support.`,
            },
            [EventType.ACCOUNT_DEACTIVATED]: {
                subject: 'Account Deactivated',
                body: 'Your account has been deactivated. If this was a mistake, please contact support.',
            },
            [EventType.SECURITY_ALERT]: {
                subject: 'Security Alert',
                body: `A new login was detected from ${payload.data?.location || 'unknown location'} on ${payload.data?.device || 'unknown device'}. If this wasn't you, please secure your account immediately.`,
            },
            [EventType.MARKETING]: {
                subject: payload.data?.subject || 'Special Offer',
                body: payload.data?.content || 'Check out our latest offers!',
            },
        };

        return templates[eventType] || { body: 'Notification' };
    }
}
