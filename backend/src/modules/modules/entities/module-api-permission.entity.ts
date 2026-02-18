import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApi } from './module-api.entity';

@Entity('module_api_permissions')
export class ModuleApiPermission {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'api_id' })
    apiId: string;

    @ManyToOne(() => ModuleApi, (api) => api.apiPermissions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'api_id' })
    api: ModuleApi;

    @Column()
    method: string;

    @Column({ name: 'permission_key' })
    permissionKey: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
