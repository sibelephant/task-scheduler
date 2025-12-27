import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { QueueModule } from '../queue/queue.module';
import { Notification } from '../notifications/entities/notification.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Notification]), QueueModule],
    controllers: [EventsController],
    providers: [EventsService],
    exports: [EventsService],
})
export class EventsModule { }
