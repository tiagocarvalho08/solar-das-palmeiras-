import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { Module } from '../modules/entities/module.entity';

@Entity('configuration_value')
@Unique(['userId', 'moduleKey', 'settingKey']) // Note: this unique constraint might need adjustment for NULL userId if your DB supports it well, or partial index. TypeORM doesn't natively support partial unique index easily in decorators, handled in migration usually.
// For now we assume typical behavior.
export class ConfigurationValue {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    userId: string | null;

    @Column({ name: 'module_key' })
    moduleKey: string;

    @Column({ name: 'module_id', type: 'uuid', nullable: true })
    moduleId: string | null;

    @ManyToOne(() => Module, { nullable: true })
    @JoinColumn({ name: 'module_id' })
    module: Module;

    @Column({ name: 'setting_key' })
    settingKey: string;

    @Column()
    type: string;

    @Column()
    value: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
