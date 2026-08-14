import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { SettingsDefinition } from './settings-definition.entity';
import { ConfigurationValue } from './configuration-value.entity';

export interface ConfigItem {
    key: string;
    type: 'boolean' | 'date' | 'color' | 'email' | 'money' | 'text' | 'number' | 'select' | 'multiselect' | 'password' | 'textarea';
    labelI18nKey: string;
    descriptionI18nKey?: string;
    defaultValue?: string;
    scope?: 'GLOBAL' | 'USER';
    options?: string[]; // For select and multiselect
    condition?: ConfigCondition;
}

export interface ConfigCondition {
    key: string;
    operator: 'eq' | 'neq';
    value: any;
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

        // Fetch all values for this module to avoid IsNull() issues in complex OR queries
        const configValues = await this.valuesRepo.find({
            where: { moduleKey },
        });


        // Map items with effective values based on scope
        const result = config.items.map(item => {
            // Find the most appropriate value: 
            // 1. If scope is USER, look for userId match. 
            // 2. If scope is GLOBAL, look for userId IS NULL.
            const effectiveVal = configValues.find(v => {
                const keyMatch = v.settingKey === item.key;
                if (!keyMatch) return false;

                if (item.scope === 'GLOBAL') {
                    return v.userId === null || v.userId === undefined;
                } else {
                    return v.userId === userId;
                }
            });


            return {
                ...item,
                value: effectiveVal ? effectiveVal.value : item.defaultValue,
            };
        });

        this.logger.log(`Otel: Finished getModuleConfig for ${moduleKey}`);
        return result;
    }

    async getValue(moduleKey: string, key: string, userId?: string): Promise<string | undefined> {
        // 1. Get module definition
        const module = this.registry.get(moduleKey);
        if (!module) return undefined;

        const itemDef = module.items.find(i => i.key === key);
        if (!itemDef) return undefined;

        // 2. Determine target user ID based on scope
        // If GLOBAL, we ignore userId and look for null.
        // If USER, we need a userId. If none provided, we might fall back to default or return undefined.
        // For this backend-to-backend helper, if scope is USER and no userId is passed, we probably just return default.

        let dbValue: ConfigurationValue | null = null;

        if (itemDef.scope === 'GLOBAL') {
            dbValue = await this.valuesRepo.findOne({
                where: { moduleKey, settingKey: key, userId: IsNull() }
            });
        } else if (userId) {
            dbValue = await this.valuesRepo.findOne({
                where: { moduleKey, settingKey: key, userId }
            });
        }

        if (dbValue) return dbValue.value;
        return itemDef.defaultValue;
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
