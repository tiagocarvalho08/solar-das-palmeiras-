import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApi } from './module-api.entity';

@Entity('module_api_permissions')
export class ModuleApiPermission {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'apiId' })
    apiId: string;

    @ManyToOne(() => ModuleApi, (api) => api.apiPermissions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'apiId' })
    api: ModuleApi;

    @Column()
    method: string;

    @Column()
    permissionKey: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
