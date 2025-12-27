export enum DeliveryChannel {
    EMAIL = 'email',
    SMS = 'sms',
    PUSH = 'push',
}

export enum NotificationStatus {
    PENDING = 'pending',
    QUEUED = 'queued',
    PROCESSING = 'processing',
    DELIVERED = 'delivered',
    FAILED = 'failed',
}

export enum DeliveryStatus {
    SUCCESS = 'success',
    FAILED = 'failed',
    PENDING = 'pending',
}

export interface NotificationPayload {
    to: string;
    subject?: string;
    body: string;
    templateId?: string;
    templateData?: Record<string, any>;
}

export interface DeliveryResult {
    success: boolean;
    messageId?: string;
    error?: string;
    provider: string;
}
