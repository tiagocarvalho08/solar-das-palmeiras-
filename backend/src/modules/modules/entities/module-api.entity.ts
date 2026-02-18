import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Module } from './module.entity';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';
import { ModuleApiPermission } from './module-api-permission.entity';

export enum ApiType {
    INTERNAL = 'interna',
    EXTERNAL = 'externa',
    PUBLIC = 'publica',
}

export enum ApiEnvironment {
    DEV = 'dev',
    HOMOLOG = 'homolog',
    PROD = 'prod',
}

export enum ApiStatus {
    ACTIVE = 'ativa',
    INACTIVE = 'desativada',
}

@Entity('module_apis')
export class ModuleApi {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'module_id' })
    moduleId: string;

    @ManyToOne(() => Module, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column({ name: 'name' })
    name: string;

    @Column({ type: 'text', nullable: true, name: 'description' })
    description: string;

    @Column({ nullable: true, name: 'system' })
    system: string;

    @Column({ nullable: true, name: 'business_domain' })
    businessDomain: string;

    @Column({ type: 'enum', enum: ApiType, default: ApiType.INTERNAL })
    type: ApiType;

    @Column({ type: 'enum', enum: ApiEnvironment, default: ApiEnvironment.DEV })
    environment: ApiEnvironment;

    @Column({ name: 'base_url' })
    baseUrl: string;

    @Column({ name: 'swagger_url', nullable: true })
    swaggerUrl: string;

    @Column({ default: '1.0.0' })
    version: string;

    @Column({ type: 'enum', enum: ApiStatus, default: ApiStatus.ACTIVE })
    status: ApiStatus;

    @Column({ name: 'context_path', nullable: true })
    contextPath: string;

    @OneToMany(() => ModuleApiEndpoint, (endpoint) => endpoint.api, { cascade: true })
    endpoints: ModuleApiEndpoint[];

    @OneToMany(() => ModuleApiPermission, (permission) => permission.api, { cascade: true })
    apiPermissions: ModuleApiPermission[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
