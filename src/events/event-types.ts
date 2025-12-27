export enum EventType {
    SIGNUP = 'signup',
    PASSWORD_RESET = 'password_reset',
    EMAIL_VERIFICATION = 'email_verification',
    ORDER_CONFIRMATION = 'order_confirmation',
    PAYMENT_SUCCESS = 'payment_success',
    PAYMENT_FAILED = 'payment_failed',
    ACCOUNT_DEACTIVATED = 'account_deactivated',
    SECURITY_ALERT = 'security_alert',
    MARKETING = 'marketing',
}

export interface EventPayload {
    userId: string;
    email?: string;
    phone?: string;
    deviceToken?: string;
    data?: Record<string, any>;
}
