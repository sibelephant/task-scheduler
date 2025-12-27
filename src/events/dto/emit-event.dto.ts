import { IsEnum, IsOptional, IsEmail, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { EventType } from '../event-types';

class EventDataDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    resetLink?: string;

    @IsOptional()
    @IsString()
    verifyLink?: string;

    @IsOptional()
    @IsString()
    orderId?: string;

    @IsOptional()
    @IsString()
    total?: string;

    @IsOptional()
    @IsString()
    amount?: string;

    @IsOptional()
    @IsString()
    transactionId?: string;

    @IsOptional()
    @IsString()
    location?: string;

    @IsOptional()
    @IsString()
    device?: string;

    @IsOptional()
    @IsString()
    subject?: string;

    @IsOptional()
    @IsString()
    content?: string;
}

export class EmitEventDto {
    @IsEnum(EventType)
    eventType: EventType;

    @IsString()
    userId: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @IsOptional()
    @IsString()
    deviceToken?: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => EventDataDto)
    data?: EventDataDto;
}
