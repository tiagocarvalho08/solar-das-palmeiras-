import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique } from 'typeorm';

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
