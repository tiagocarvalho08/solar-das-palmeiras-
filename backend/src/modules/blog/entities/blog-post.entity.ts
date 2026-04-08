import { Entity, Column, ManyToOne, JoinColumn, DeleteDateColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { User } from '../../users/user.entity';

@Entity('blog_posts')
export class BlogPost extends BaseEntity {
    @Column()
    title: string;

    @Index({ unique: true })
    @Column()
    slug: string;

    @Column({ name: 'is_featured', default: false })
    isFeatured: boolean;

    @Column({ name: 'cover_image', type: 'text', nullable: true })
    coverImage: string;

    @Column({ type: 'text' })
    content: string;

    @Column({ type: 'text', nullable: true })
    summary: string;

    @Column({ default: 0 })
    views: number;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ name: 'published_at', type: 'timestamp', nullable: true })
    publishedAt: Date;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'author_id' })
    author: User;

    @Column({ name: 'author_id' })
    authorId: string;

    @Column({ name: 'menu_item', nullable: true })
    menuItem: string;

    @Column({ name: 'display_date', type: 'timestamp', nullable: true })
    displayDate: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt: Date;
}
