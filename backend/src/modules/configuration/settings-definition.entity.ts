import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Unique } from 'typeorm';

@Entity('settings_definition')
@Unique(['moduleKey', 'settingKey'])
export class SettingsDefinition {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'module_key' })
    moduleKey: string;

    @Column({ name: 'setting_key' })
    settingKey: string;

    @Column()
    type: string; // 'boolean', 'date', 'color', 'email', 'money', 'text', 'number', 'select', 'password'

    @Column({ name: 'label_i18n_key' })
    labelI18nKey: string;

    @Column({ name: 'description_i18n_key', nullable: true })
    descriptionI18nKey: string;

    @Column({ name: 'default_value', nullable: true })
    defaultValue: string;

    @Column({ default: 'USER' })
    scope: 'GLOBAL' | 'USER';

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
