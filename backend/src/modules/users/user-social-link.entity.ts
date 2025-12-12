import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('user_social_links')
export class UserSocialLink {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    network: string;

    @Column()
    url: string;

    @ManyToOne(() => User, (user) => user.socialLinks, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'userId' })
    user: User;

    @Column()
    userId: string;
}
