import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';
import { BaseEntity } from '../../../shared/base.entity';

export enum HeaderSource {
    REQUEST = 'request',
    RESPONSE = 'response',
}

@Entity('modules_module_api_headers')
export class ModuleApiHeader extends BaseEntity {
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
}
