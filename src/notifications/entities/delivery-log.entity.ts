import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { DeliveryStatus } from '../types/notification.types';
import { Notification } from './notification.entity';

@Entity('delivery_logs')
export class DeliveryLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    notificationId: string;

    @ManyToOne(() => Notification, (notification) => notification.deliveryLogs)
    @JoinColumn({ name: 'notificationId' })
    notification: Notification;

    @Column()
    provider: string;

    @Column({
        type: 'enum',
        enum: DeliveryStatus,
    })
    status: DeliveryStatus;

    @Column({ nullable: true })
    messageId: string;

    @Column({ nullable: true, type: 'text' })
    errorMessage: string;

    @Column()
    attemptNumber: number;

    @Column({ type: 'jsonb', nullable: true })
    metadata: Record<string, any>;

    @CreateDateColumn()
    createdAt: Date;
}
