import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApi } from './module-api.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_module_api_permissions')
export class ModuleApiPermission extends BaseEntity {
    @Column({ name: 'api_id' })
    apiId: string;

    @ManyToOne(() => ModuleApi, (api) => api.apiPermissions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'api_id' })
    api: ModuleApi;

    @Column()
    method: string;

    @Column({ name: 'permission_key' })
    permissionKey: string;
}
