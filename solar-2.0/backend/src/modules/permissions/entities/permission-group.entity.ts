import { Entity, Column, ManyToMany, JoinTable } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Permission } from './permission.entity';

export enum PermissionGroupStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}

@Entity('permissions_groups')
export class PermissionGroup extends BaseEntity {
    @Column({ unique: true })
    name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({
        type: 'enum',
        enum: PermissionGroupStatus,
        default: PermissionGroupStatus.ACTIVE
    })
    status: PermissionGroupStatus;

    @ManyToMany(() => Permission)
    @JoinTable({
        name: 'permissions_group_permissions',
        joinColumn: { name: 'group_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' }
    })
    permissions: Permission[];
}
