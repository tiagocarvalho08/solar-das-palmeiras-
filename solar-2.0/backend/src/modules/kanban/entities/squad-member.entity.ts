import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Squad } from './squad.entity';
import { User } from '../../users/user.entity';

@Entity('kanban_squad_members')
@Unique(['squadId', 'userId'])
export class SquadMember extends BaseEntity {
    @Column({ name: 'squad_id' })
    squadId: string;

    @ManyToOne(() => Squad, (squad) => squad.members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'squad_id' })
    squad: Squad;

    @Column({ name: 'user_id' })
    userId: string;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'last_read_chat_at', type: 'timestamp', nullable: true })
    lastReadChatAt: Date;
}
