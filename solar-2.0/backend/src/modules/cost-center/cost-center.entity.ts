import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

import { BaseEntity } from '../../shared/base.entity';

@Entity('cost_centers_base')
export class CostCenter extends BaseEntity {
    @Index({ unique: true })
    @Column({ name: 'code', length: 20 })
    code: string;

    @Index()
    @Column({ name: 'name', length: 150 })
    name: string;

    @Column({ name: 'description', length: 500, nullable: true })
    description: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;
}
