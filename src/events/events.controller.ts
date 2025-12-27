import { Controller, Post, Body, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { EventsService } from './events.service';
import { EmitEventDto } from './dto/emit-event.dto';
import { EventType } from './event-types';

@Controller('events')
export class EventsController {
    constructor(private readonly eventsService: EventsService) { }

    @Post()
    @HttpCode(HttpStatus.ACCEPTED)
    async emitEvent(@Body() dto: EmitEventDto) {
        const results = await this.eventsService.emitEvent(dto.eventType, {
            userId: dto.userId,
            email: dto.email,
            phone: dto.phone,
            deviceToken: dto.deviceToken,
            data: dto.data,
        });

        return {
            message: 'Event processed',
            eventType: dto.eventType,
            notifications: results,
        };
    }

    // Convenience endpoints for common events

    @Post('signup')
    @HttpCode(HttpStatus.ACCEPTED)
    async signupEvent(
        @Body() body: { userId: string; email: string; name?: string },
    ) {
        return this.emitEvent({
            eventType: EventType.SIGNUP,
            userId: body.userId,
            email: body.email,
            data: { name: body.name },
        });
    }

    @Post('password-reset')
    @HttpCode(HttpStatus.ACCEPTED)
    async passwordResetEvent(
        @Body() body: { userId: string; email: string; resetLink: string },
    ) {
        return this.emitEvent({
            eventType: EventType.PASSWORD_RESET,
            userId: body.userId,
            email: body.email,
            data: { resetLink: body.resetLink },
        });
    }

    @Post('order-confirmation')
    @HttpCode(HttpStatus.ACCEPTED)
    async orderConfirmationEvent(
        @Body()
        body: {
            userId: string;
            email: string;
            phone?: string;
            orderId: string;
            total: string;
        },
    ) {
        return this.emitEvent({
            eventType: EventType.ORDER_CONFIRMATION,
            userId: body.userId,
            email: body.email,
            phone: body.phone,
            data: { orderId: body.orderId, total: body.total },
        });
    }

    @Get('types')
    getEventTypes() {
        return {
            eventTypes: Object.values(EventType),
        };
    }
}
