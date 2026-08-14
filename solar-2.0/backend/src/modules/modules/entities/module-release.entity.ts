import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Module } from './module.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_module_releases')
export class ModuleRelease extends BaseEntity {
    @Column({ name: 'module_id' })
    moduleId: string;

    @ManyToOne(() => Module, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column()
    version: string;

    @Column({ type: 'text' })
    notes: string;
}
