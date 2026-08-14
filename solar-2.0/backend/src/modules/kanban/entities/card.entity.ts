import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Lane } from './lane.entity';
import { User } from '../../users/user.entity';
import { CardComment } from './card-comment.entity';
import { CardType } from './card-type.entity';

@Entity('kanban_cards')
export class Card extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'timestamp', nullable: true, name: 'target_date' })
    targetDate: Date;

    @Column({ type: 'varchar', length: 50, default: 'TODO' })
    status: string;

    @Column({ type: 'int', default: 0 })
    order: number;

    @Column({ type: 'int', default: 0 })
    points: number;

    @Column({ type: 'boolean', default: false, name: 'is_community' })
    isCommunity: boolean;

    @Column({ type: 'uuid', name: 'lane_id' })
    laneId: string;

    @ManyToOne(() => Lane, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lane_id' })
    lane: Lane;

    @Column({ type: 'uuid', name: 'assignee_id', nullable: true })
    assigneeId: string;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'assignee_id' })
    assignee: User;

    @Column({ type: 'uuid', name: 'reporter_id' })
    reporterId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'reporter_id' })
    reporter: User;

    @OneToMany(() => CardComment, (comment) => comment.card)
    comments: CardComment[];

    @Column({ type: 'timestamp', nullable: true, name: 'completed_at' })
    completedAt: Date;

    @Column({ type: 'uuid', name: 'type_id', nullable: true })
    typeId: string;

    @ManyToOne(() => CardType, { nullable: true })
    @JoinColumn({ name: 'type_id' })
    type: CardType;

    @Column({ type: 'uuid', name: 'parent_id', nullable: true })
    parentId: string;

    @ManyToOne(() => Card, { nullable: true })
    @JoinColumn({ name: 'parent_id' })
    parent: Card;
}
