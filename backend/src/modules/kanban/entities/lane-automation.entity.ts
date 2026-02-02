import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Lane } from './lane.entity';

export enum AutomationType {
    STATUS_CHANGE = 'STATUS_CHANGE',
    NOTIFICATION = 'NOTIFICATION',
    AI_UPDATE = 'AI_UPDATE'
}

@Entity('kanban_lane_automations')
export class LaneAutomation extends BaseEntity {
    @Column({ type: 'uuid', name: 'lane_id' })
    laneId: string;

    @ManyToOne(() => Lane, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lane_id' })
    lane: Lane;

    @Column({ type: 'enum', enum: AutomationType })
    type: AutomationType;

    @Column({ type: 'jsonb' })
    config: any;

    @Column({ type: 'boolean', default: true, name: 'is_active' })
    isActive: boolean;
}
