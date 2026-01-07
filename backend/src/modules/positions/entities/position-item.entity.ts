import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Position } from './position.entity';

export enum PositionItemType {
    RESPONSIBILITY = 'RESPONSIBILITY',
    TECH_SKILL = 'TECH_SKILL',
    BEHAVIOR_SKILL = 'BEHAVIOR_SKILL',
    MANDATORY_REQ = 'MANDATORY_REQ',
    DESIRABLE_REQ = 'DESIRABLE_REQ',
}

@Entity('position_items')
export class PositionItem extends BaseEntity {
    @Column({
        type: 'enum',
        enum: PositionItemType,
    })
    type: PositionItemType;

    @Column({ type: 'text' })
    content: string;

    @ManyToOne(() => Position, (position) => position.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'position_id' })
    position: Position;

    @Column({ name: 'position_id' })
    positionId: string;
}
