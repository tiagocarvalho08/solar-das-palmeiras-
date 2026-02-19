import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';
import { BaseEntity } from '../../../shared/base.entity';

export enum ParameterSource {
    QUERY = 'query',
    PATH = 'path',
}

@Entity('modules_module_api_parameters')
export class ModuleApiParameter extends BaseEntity {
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
}
