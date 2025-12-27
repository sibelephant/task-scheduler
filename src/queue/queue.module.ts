import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NotificationProducer } from './notification.producer';
import { NotificationProcessor } from './notification.processor';
import { ProvidersModule } from '../providers/providers.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from '../notifications/entities/notification.entity';
import { DeliveryLog } from '../notifications/entities/delivery-log.entity';

export const NOTIFICATION_QUEUE = 'notification-queue';

@Module({
    imports: [
        BullModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                redis: {
                    host: configService.get<string>('REDIS_HOST'),
                    port: configService.get<number>('REDIS_PORT'),
                    password: configService.get<string>('REDIS_PASSWORD') || undefined,
                },
                defaultJobOptions: {
                    removeOnComplete: true,
                    removeOnFail: false,
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000, // Start with 5 second delay
                    },
                },
            }),
            inject: [ConfigService],
        }),
        BullModule.registerQueue({
            name: NOTIFICATION_QUEUE,
        }),
        TypeOrmModule.forFeature([Notification, DeliveryLog]),
        ProvidersModule,
    ],
    providers: [NotificationProducer, NotificationProcessor],
    exports: [NotificationProducer],
})
export class QueueModule { }
