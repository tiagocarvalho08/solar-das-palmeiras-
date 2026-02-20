import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { User } from '../../users/user.entity';
import { PermissionGroup } from './permission-group.entity';

@Entity('permissions_user_groups')
export class UserGroup {
    @PrimaryColumn({ name: 'user_id' })
    userId: string;

    @PrimaryColumn({ name: 'group_id' })
    groupId: string;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;

    @ManyToOne(() => PermissionGroup, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'group_id' })
    group: PermissionGroup;

    @CreateDateColumn({ name: 'assigned_at' })
    assignedAt: Date;

    @Column({ name: 'assigned_by', nullable: true })
    assignedBy: string;
}
