import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';
import { DeliveryChannel, NotificationStatus } from '../types/notification.types';
import { DeliveryLog } from './delivery-log.entity';

@Entity('notifications')
export class Notification {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    userId: string;

    @Column({
        type: 'enum',
        enum: DeliveryChannel,
    })
    channel: DeliveryChannel;

    @Column()
    eventType: string;

    @Column({ type: 'jsonb' })
    payload: {
        to: string;
        subject?: string;
        body: string;
        templateData?: Record<string, any>;
    };

    @Column({
        type: 'enum',
        enum: NotificationStatus,
        default: NotificationStatus.PENDING,
    })
    status: NotificationStatus;

    @Column({ default: 0 })
    retryCount: number;

    @Column({ default: 3 })
    maxRetries: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @Column({ nullable: true })
    deliveredAt: Date;

    @OneToMany(() => DeliveryLog, (log) => log.notification)
    deliveryLogs: DeliveryLog[];
}
