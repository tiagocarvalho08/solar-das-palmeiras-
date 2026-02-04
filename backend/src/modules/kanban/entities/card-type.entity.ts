import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Squad } from './squad.entity';

@Entity('kanban_card_types')
export class CardType extends BaseEntity {
    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({ type: 'varchar', length: 7 })
    color: string;

    @Column({ type: 'uuid', name: 'squad_id' })
    squadId: string;

    @ManyToOne(() => Squad, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'squad_id' })
    squad: Squad;
}
