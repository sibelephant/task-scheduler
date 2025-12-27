import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { Notification } from './entities/notification.entity';
import { DeliveryLog } from './entities/delivery-log.entity';
import { QueueModule } from '../queue/queue.module';

@Module({
    imports: [TypeOrmModule.forFeature([Notification, DeliveryLog]), QueueModule],
    controllers: [NotificationsController],
    providers: [NotificationsService],
    exports: [NotificationsService],
})
export class NotificationsModule { }
