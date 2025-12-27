import {
    Controller,
    Post,
    Get,
    Param,
    Body,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { SendNotificationDto } from './dto/create-notification.dto';

@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    @Post()
    @HttpCode(HttpStatus.ACCEPTED)
    async send(@Body() dto: SendNotificationDto) {
        return this.notificationsService.send(dto);
    }

    @Get('stats')
    async getStats() {
        return this.notificationsService.getStats();
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.notificationsService.findOne(id);
    }

    @Get(':id/logs')
    async getDeliveryLogs(@Param('id') id: string) {
        return this.notificationsService.getDeliveryLogs(id);
    }

    @Get('user/:userId')
    async findByUser(@Param('userId') userId: string) {
        return this.notificationsService.findByUser(userId);
    }
}
