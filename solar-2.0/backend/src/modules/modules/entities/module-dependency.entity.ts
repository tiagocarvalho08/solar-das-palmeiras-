import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Module } from './module.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('modules_dependencies')
export class ModuleDependency extends BaseEntity {
    @Column({ name: 'module_id' })
    moduleId: string;

    @ManyToOne(() => Module, (module) => module.moduleDependencies, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column({ name: 'dependency_module_id' })
    dependencyModuleId: string;

    @Column({ name: 'dependency_name' })
    dependencyName: string;
}
