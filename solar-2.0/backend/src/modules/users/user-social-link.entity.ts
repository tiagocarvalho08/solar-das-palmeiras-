import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';
import { BaseEntity } from '../../shared/base.entity';

@Entity('users_social_links')
export class UserSocialLink extends BaseEntity {
    @Column()
    network: string;

    @Column()
    url: string;

    @ManyToOne(() => User, (user) => user.socialLinks, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
}
