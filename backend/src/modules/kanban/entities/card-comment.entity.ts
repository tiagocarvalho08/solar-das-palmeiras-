import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Card } from './card.entity';
import { User } from '../../users/user.entity';

export enum CommentType {
    PUBLIC = 'PUBLIC',
    INTERNAL = 'INTERNAL',
}

@Entity('kanban_card_comments')
export class CardComment extends BaseEntity {
    @Column({ type: 'text' })
    content: string;

    @Column({
        type: 'enum',
        enum: CommentType,
        default: CommentType.PUBLIC,
    })
    type: CommentType;

    @Column({ type: 'uuid', name: 'card_id' })
    cardId: string;

    @ManyToOne(() => Card, (card) => card.comments, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'card_id' })
    card: Card;

    @Column({ type: 'uuid', name: 'author_id' })
    authorId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'author_id' })
    author: User;
}
