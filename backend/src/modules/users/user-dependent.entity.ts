import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../shared/base.entity';
import { User } from './user.entity';

@Entity('users_dependents')
export class UserDependent extends BaseEntity {
    @Column({ name: 'name', length: 255 })
    name: string;

    @Column({ name: 'date_of_birth', type: 'date' })
    dateOfBirth: string;

    @ManyToOne(() => User, user => user.dependents, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'user_id' })
    userId: string;
}
