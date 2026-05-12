import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Lead } from './lead.entity';
import { User } from '../../users/user.entity';

export enum TaskPriority {
    HIGH = 'HIGH',
    MEDIUM = 'MEDIUM',
    LOW = 'LOW',
}

export enum TaskStatus {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    IGNORED = 'IGNORED',
}

@Entity('salespilot_tasks')
export class Task extends BaseEntity {
    @ManyToOne(() => Lead, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lead_id' })
    lead: Lead;

    @Column({ name: 'lead_id' })
    leadId: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'user_id' })
    user: User | null;

    @Column({ name: 'user_id', nullable: true })
    userId: string | null;

    @Column()
    title: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ name: 'due_date', type: 'timestamp', nullable: true })
    dueDate?: Date;

    @Column({
        type: 'varchar',
        default: TaskPriority.MEDIUM
    })
    priority: TaskPriority;

    @Column({
        type: 'varchar',
        default: TaskStatus.PENDING
    })
    status: TaskStatus;
}
