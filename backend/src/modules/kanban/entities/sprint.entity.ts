import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Squad } from './squad.entity';
import { Lane } from './lane.entity';

export enum SprintStatus {
    OPEN = 'open',
    ACTIVE = 'active',
    CLOSED = 'closed',
}

@Entity('kanban_sprints')
export class Sprint extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'text', nullable: true })
    goal: string;

    @Column({ type: 'date', name: 'start_date' })
    startDate: Date;

    @Column({ type: 'date', name: 'end_date' })
    endDate: Date;

    @Column({ type: 'boolean', default: false, name: 'is_active' })
    isActive: boolean;

    @Column({ type: 'varchar', length: 20, default: SprintStatus.OPEN })
    status: SprintStatus;

    @Column({ type: 'uuid', name: 'squad_id' })
    squadId: string;

    @ManyToOne(() => Squad, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'squad_id' })
    squad: Squad;

    @OneToMany(() => Lane, (lane) => lane.sprint)
    lanes: Lane[];
}

