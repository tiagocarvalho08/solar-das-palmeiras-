import { Entity, Column, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { Module } from '../modules/entities/module.entity';
import { BaseEntity } from '../../shared/base.entity';

@Entity('configuration_values')
@Unique(['userId', 'moduleKey', 'settingKey'])
export class ConfigurationValue extends BaseEntity {
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    userId: string | null;

    @Column({ name: 'module_key' })
    moduleKey: string;

    @Column({ name: 'module_id', type: 'uuid', nullable: true })
    moduleId: string | null;

    @ManyToOne(() => Module, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column({ name: 'setting_key' })
    settingKey: string;

    @Column()
    type: string;

    @Column()
    value: string;
}
