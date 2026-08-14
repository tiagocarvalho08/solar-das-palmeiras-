import { Entity, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { ModuleApi } from './module-api.entity';
import { ModuleApiParameter } from './module-api-parameter.entity';
import { ModuleApiHeader } from './module-api-header.entity';
import { ModuleApiResponse } from './module-api-response.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_module_api_endpoints')
export class ModuleApiEndpoint extends BaseEntity {
    @Column({ name: 'api_id' })
    apiId: string;

    @ManyToOne(() => ModuleApi, (api) => api.endpoints, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'api_id' })
    api: ModuleApi;

    @Column()
    method: string;

    @Column()
    path: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'text', nullable: true, name: 'request_payload_schema' })
    requestPayloadSchema: string;

    @Column({ type: 'text', nullable: true, name: 'request_example' })
    requestExample: string;

    @OneToMany(() => ModuleApiParameter, (param) => param.endpoint, { cascade: true })
    parameters: ModuleApiParameter[];

    @OneToMany(() => ModuleApiHeader, (header) => header.endpoint, { cascade: true })
    headers: ModuleApiHeader[];

    @OneToMany(() => ModuleApiResponse, (response) => response.endpoint, { cascade: true })
    responses: ModuleApiResponse[];
}
