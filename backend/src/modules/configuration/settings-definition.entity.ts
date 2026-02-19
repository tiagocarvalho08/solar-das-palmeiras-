import { Entity, Column, Unique } from 'typeorm';
import { BaseEntity } from '../../shared/base.entity';

@Entity('configuration_settings_definitions')
@Unique(['moduleKey', 'settingKey'])
export class SettingsDefinition extends BaseEntity {
    @Column({ name: 'module_key' })
    moduleKey: string;

    @Column({ name: 'setting_key' })
    settingKey: string;

    @Column()
    type: string;

    @Column({ name: 'label_i18n_key' })
    labelI18nKey: string;

    @Column({ name: 'description_i18n_key', nullable: true })
    descriptionI18nKey: string;

    @Column({ name: 'default_value', nullable: true })
    defaultValue: string;

    @Column({ default: 'USER' })
    scope: 'GLOBAL' | 'USER';
}
