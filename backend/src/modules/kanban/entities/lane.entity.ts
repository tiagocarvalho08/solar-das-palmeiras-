import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Sprint } from './sprint.entity';

@Entity('kanban_lanes')
export class Lane extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'int', default: 0 })
    order: number;

    @Column({ type: 'boolean', default: false, name: 'is_backlog' })
    isBacklog: boolean;

    @Column({ type: 'uuid', name: 'sprint_id' })
    sprintId: string;

    @ManyToOne(() => Sprint, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'sprint_id' })
    sprint: Sprint;
}
