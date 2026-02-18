import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';

export enum ParameterSource {
    QUERY = 'query',
    PATH = 'path',
}

@Entity('module_api_parameters')
export class ModuleApiParameter {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'endpoint_id' })
    endpointId: string;

    @ManyToOne(() => ModuleApiEndpoint, (endpoint) => endpoint.parameters, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'endpoint_id' })
    endpoint: ModuleApiEndpoint;

    @Column()
    name: string;

    @Column({ type: 'enum', enum: ParameterSource, default: ParameterSource.QUERY })
    source: ParameterSource;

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
