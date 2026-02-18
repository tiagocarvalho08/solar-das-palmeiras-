import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';

export enum HeaderSource {
    REQUEST = 'request',
    RESPONSE = 'response',
}

@Entity('module_api_headers')
export class ModuleApiHeader {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'endpoint_id' })
    endpointId: string;

    @ManyToOne(() => ModuleApiEndpoint, (endpoint) => endpoint.headers, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'endpoint_id' })
    endpoint: ModuleApiEndpoint;

    @Column()
    name: string;

    @Column({ type: 'enum', enum: HeaderSource, default: HeaderSource.REQUEST })
    source: HeaderSource;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ default: false })
    required: boolean;

    @Column({ type: 'text', nullable: true })
    example: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
