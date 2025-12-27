import { Injectable, Logger } from '@nestjs/common';
import { DeliveryChannel } from '../notifications/types/notification.types';
import { NotificationProvider } from './provider.interface';
import { EmailProvider } from './email.provider';
import { SmsProvider } from './sms.provider';
import { PushProvider } from './push.provider';

@Injectable()
export class ProviderFactory {
    private readonly logger = new Logger(ProviderFactory.name);
    private readonly providers: Map<DeliveryChannel, NotificationProvider>;

    constructor(
        private readonly emailProvider: EmailProvider,
        private readonly smsProvider: SmsProvider,
        private readonly pushProvider: PushProvider,
    ) {
        this.providers = new Map<DeliveryChannel, NotificationProvider>();
        this.providers.set(DeliveryChannel.EMAIL, emailProvider);
        this.providers.set(DeliveryChannel.SMS, smsProvider);
        this.providers.set(DeliveryChannel.PUSH, pushProvider);

        this.logger.log('Provider factory initialized with all channels');
    }

    getProvider(channel: DeliveryChannel): NotificationProvider {
        const provider = this.providers.get(channel);

        if (!provider) {
            throw new Error(`No provider found for channel: ${channel}`);
        }

        if (!provider.isAvailable()) {
            throw new Error(`Provider for channel ${channel} is not available`);
        }

        return provider;
    }

    getAllProviders(): NotificationProvider[] {
        return Array.from(this.providers.values());
    }

    getAvailableChannels(): DeliveryChannel[] {
        return Array.from(this.providers.entries())
            .filter(([, provider]) => provider.isAvailable())
            .map(([channel]) => channel);
    }
}
