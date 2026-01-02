import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { SettingsDefinition } from './settings-definition.entity';
import { ConfigurationValue } from './configuration-value.entity';

export interface ConfigItem {
    key: string;
    type: 'boolean' | 'date' | 'color' | 'email' | 'money' | 'text' | 'number' | 'select';
    labelI18nKey: string;
    descriptionI18nKey?: string;
    defaultValue?: string;
    scope?: 'GLOBAL' | 'USER';
    options?: string[]; // For select
}

export interface ConfigModule {
    key: string;
    labelI18nKey: string;
    icon?: string;
    category?: string;
    order?: number;
    items: ConfigItem[];
}

@Injectable()
export class ConfigurationService implements OnModuleInit {
    private readonly logger = new Logger(ConfigurationService.name);
    private readonly registry = new Map<string, ConfigModule>();

    constructor(
        @InjectRepository(SettingsDefinition)
        private definitionsRepo: Repository<SettingsDefinition>,
        @InjectRepository(ConfigurationValue)
        private valuesRepo: Repository<ConfigurationValue>,
    ) { }

    onModuleInit() {
        this.logger.log('ConfigurationService initialized');
    }

    registerModule(config: ConfigModule) {
        this.logger.log(`Registering configuration for module: ${config.key}`);
        this.registry.set(config.key, config);
        // Optional: Sync definitions to DB for audit/cache
        this.syncDefinitions(config);
    }

    private async syncDefinitions(config: ConfigModule) {
        for (const item of config.items) {
            // Upsert definition
            // This is a naive implementation, ideally we might want to check diffs
            const existing = await this.definitionsRepo.findOneBy({
                moduleKey: config.key,
                settingKey: item.key,
            });

            if (!existing) {
                await this.definitionsRepo.save({
                    moduleKey: config.key,
                    settingKey: item.key,
                    type: item.type,
                    labelI18nKey: item.labelI18nKey,
                    descriptionI18nKey: item.descriptionI18nKey,
                    defaultValue: item.defaultValue,
                    scope: item.scope || 'USER',
                });
            }
        }
    }

    getModules() {
        this.logger.log('Otel: Starting getModules');
        const modules = Array.from(this.registry.values()).map(m => ({
            key: m.key,
            labelI18nKey: m.labelI18nKey,
            icon: m.icon,
            category: m.category,
            order: m.order,
        }));
        this.logger.log('Otel: Finished getModules');
        return modules;
    }

    async getModuleConfig(moduleKey: string, userId: string) {
        this.logger.log(`Otel: Starting getModuleConfig for ${moduleKey} user ${userId}`);
        const config = this.registry.get(moduleKey);
        if (!config) {
            this.logger.warn(`Module ${moduleKey} not found in registry`);
            return null;
        }

        // Fetch user values
        const userValues = await this.valuesRepo.find({
            where: { moduleKey, userId: userId }, // Scope USER
        });

        // Fetch global values (if any logic requires checking global overrides or defaults)
        // For simplicity, we assume we fetch user specifics. If not found, we fallback to default in code.

        // Map items with effective values
        const result = config.items.map(item => {
            const userVal = userValues.find(v => v.settingKey === item.key);
            return {
                ...item,
                value: userVal ? userVal.value : item.defaultValue,
            };
        });

        this.logger.log(`Otel: Finished getModuleConfig for ${moduleKey}`);
        return result;
    }

    async saveConfig(moduleKey: string, payload: { settingKey: string; value: string }[], userId: string) {
        this.logger.log(`Otel: Starting saveConfig for ${moduleKey} user ${userId}`);

        // Validate module exists
        const config = this.registry.get(moduleKey);
        if (!config) throw new Error('Module not found');

        for (const p of payload) {
            const itemDef = config.items.find(i => i.key === p.settingKey);
            if (!itemDef) continue; // Skip unknown settings

            // TODO: Add type validation here (e.g. check if boolean, date is valid)

            // Check scope
            const targetUserId = itemDef.scope === 'GLOBAL' ? null : userId;
            // Note: Normal users shouldn't be able to edit GLOBAL settings, strictly speaking.
            // We assume here user has permission or logic allows it. 
            // For GLOBAL, we might want to check roles. Skipping for MVP scope.

            // We assume here user has permission or logic allows it. 
            // For GLOBAL, we might want to check roles. Skipping for MVP scope.

            let entity = await this.valuesRepo.findOne({
                where: {
                    moduleKey,
                    settingKey: p.settingKey,
                    userId: targetUserId === null ? IsNull() : targetUserId,
                }
            });

            if (!entity) {
                entity = this.valuesRepo.create({
                    moduleKey,
                    settingKey: p.settingKey,
                    userId: targetUserId,
                    type: itemDef.type,
                });
            }

            entity.value = p.value;
            await this.valuesRepo.save(entity);
        }

        this.logger.log(`Otel: Finished saveConfig for ${moduleKey}`);
    }
}
