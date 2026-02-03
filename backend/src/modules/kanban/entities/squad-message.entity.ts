import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Squad } from './squad.entity';
import { Sprint } from './sprint.entity';
import { User } from '../../users/user.entity';

@Entity('kanban_squad_messages')
export class SquadMessage extends BaseEntity {
    @Column({ type: 'text' })
    content: string;

    @Column({ type: 'uuid', name: 'squad_id' })
    squadId: string;

    @ManyToOne(() => Squad, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'squad_id' })
    squad: Squad;

    @Column({ type: 'uuid', name: 'sprint_id', nullable: true })
    sprintId: string;

    @ManyToOne(() => Sprint, { onDelete: 'CASCADE', nullable: true })
    @JoinColumn({ name: 'sprint_id' })
    sprint: Sprint;

    @Column({ type: 'uuid', name: 'author_id' })
    authorId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'author_id' })
    author: User;

    @Column({ type: 'uuid', name: 'parent_message_id', nullable: true })
    parentMessageId: string;

    @ManyToOne(() => SquadMessage, (message) => message.replies, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'parent_message_id' })
    parentMessage: SquadMessage;

    @OneToMany(() => SquadMessage, (message) => message.parentMessage)
    replies: SquadMessage[];
}
