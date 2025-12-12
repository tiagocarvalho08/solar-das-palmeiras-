import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

import { BaseEntity } from '../../shared/base.entity';

@Entity('cost_centers')
export class CostCenter extends BaseEntity {


    @Index({ unique: true })
    @Column({ length: 20 })
    code: string;

    @Index()
    @Column({ length: 150 })
    name: string;

    @Column({ length: 500, nullable: true })
    description: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

}
