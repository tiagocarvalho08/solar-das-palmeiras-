import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { PermissionGroup } from './permission-group.entity';

@Entity('permissions_group_home')
export class PermissionGroupHome extends BaseEntity {
    @Column({ name: 'group_id' })
    groupId: string;

    @Column({ name: 'home_path' })
    homePath: string;

    @Column({ type: 'int', default: 0 })
    priority: number;

    @ManyToOne(() => PermissionGroup, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'group_id' })
    group: PermissionGroup;
}
