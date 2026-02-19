import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_module_api_responses')
export class ModuleApiResponse extends BaseEntity {
    @Column({ name: 'endpoint_id' })
    endpointId: string;

    @ManyToOne(() => ModuleApiEndpoint, (endpoint) => endpoint.responses, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'endpoint_id' })
    endpoint: ModuleApiEndpoint;

    @Column({ name: 'status_code' })
    statusCode: number;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'text', nullable: true, name: 'body_schema' })
    bodySchema: string;

    @Column({ type: 'text', nullable: true, name: 'body_example' })
    bodyExample: string;
}
