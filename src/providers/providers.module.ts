import { Module } from '@nestjs/common';
import { EmailProvider } from './email.provider';
import { SmsProvider } from './sms.provider';
import { PushProvider } from './push.provider';
import { ProviderFactory } from './provider.factory';

@Module({
    providers: [EmailProvider, SmsProvider, PushProvider, ProviderFactory],
    exports: [EmailProvider, SmsProvider, PushProvider, ProviderFactory],
})
export class ProvidersModule { }
