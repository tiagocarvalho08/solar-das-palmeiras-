import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ModuleApiEndpoint } from './module-api-endpoint.entity';

@Entity('module_api_responses')
export class ModuleApiResponse {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'endpoint_id' })
    endpointId: string;

    @ManyToOne(() => ModuleApiEndpoint, (endpoint) => endpoint.responses, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'endpoint_id' })
    endpoint: ModuleApiEndpoint;

    @Column()
    statusCode: number;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'text', nullable: true, name: 'body_example' })
    bodyExample: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
