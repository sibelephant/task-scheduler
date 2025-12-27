import {
    IsEnum,
    IsString,
    IsOptional,
    IsEmail,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DeliveryChannel } from '../types/notification.types';

class NotificationPayloadDto {
    @IsString()
    to: string;

    @IsOptional()
    @IsString()
    subject?: string;

    @IsString()
    body: string;

    @IsOptional()
    templateData?: Record<string, any>;
}

export class CreateNotificationDto {
    @IsString()
    userId: string;

    @IsEnum(DeliveryChannel)
    channel: DeliveryChannel;

    @IsString()
    eventType: string;

    @ValidateNested()
    @Type(() => NotificationPayloadDto)
    payload: NotificationPayloadDto;
}

export class SendNotificationDto {
    @IsEnum(DeliveryChannel)
    channel: DeliveryChannel;

    @IsString()
    to: string;

    @IsOptional()
    @IsString()
    subject?: string;

    @IsString()
    body: string;

    @IsString()
    userId: string;
}
