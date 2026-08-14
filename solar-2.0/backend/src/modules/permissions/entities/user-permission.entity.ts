import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { User } from '../../users/user.entity';
import { Permission } from './permission.entity';

@Entity('permissions_user_permissions')
export class UserPermission extends BaseEntity {
    @Column({ name: 'user_id' })
    userId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'user_id' })
    user: User;

    @Column({ name: 'permission_id' })
    permissionId: string;

    @ManyToOne(() => Permission)
    @JoinColumn({ name: 'permission_id' })
    permission: Permission;

    @Column({ name: 'granted_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
    grantedAt: Date;

    @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
    expiresAt: Date | null;

    @Column({ name: 'granted_by_user_id', nullable: true })
    grantedByUserId: string | null;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'granted_by_user_id' })
    grantedByUser: User;
}
