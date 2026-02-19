import { Entity, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { User } from '../../users/user.entity';
import { Permission } from './permission.entity';

export enum PermissionRequestStatus {
    PENDING = 'PENDING',
    APPROVED = 'APPROVED',
    DENIED = 'DENIED',
    EXPIRED = 'EXPIRED',
}

@Entity('permissions_request_permissions')
export class PermissionRequest extends BaseEntity {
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

    @Column({
        type: 'enum',
        enum: PermissionRequestStatus,
        default: PermissionRequestStatus.PENDING,
    })
    status: PermissionRequestStatus;

    @CreateDateColumn({ name: 'requested_at' })
    requestedAt: Date;

    @Column({ name: 'requested_expires_at', type: 'timestamp', nullable: true })
    requestedExpiresAt: Date | null;

    @Column({ name: 'approver_user_id', nullable: true })
    approverUserId: string | null;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'approver_user_id' })
    approverUser: User;

    @Column({ name: 'denial_reason', type: 'text', nullable: true })
    denialReason: string | null;

    @Column({ name: 'is_resubmission', default: false })
    isResubmission: boolean;

    @Column({ type: 'text', nullable: true })
    justification: string | null;
}
