
import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Settings } from './settings.entity';
import { SystemSettings, UpdateSettingsDto } from './settings.model';

@Injectable()
export class CustomizationService implements OnModuleInit {
    constructor(
        @InjectRepository(Settings)
        private settingsRepository: Repository<Settings>,
    ) { }

    private readonly defaultSettings: Partial<Settings> = {
        title: 'Platform',
        primaryColor: '#2563eb', // blue-600
        inputBackgroundColor: '#ffffff',
        menuItems: [
            { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
            { label: 'Tasks', path: '/tasks', icon: 'CheckSquare' },
            { label: 'Customers', path: '/customers', icon: 'Users' },
            { label: 'Settings', path: '/settings', icon: 'Settings' },
            { label: 'DB Editor', path: '/db-editor', icon: 'Database' },
        ],
    };

    async onModuleInit() {
        // Ensure default settings exist
        const count = await this.settingsRepository.count();
        if (count === 0) {
            await this.settingsRepository.save(this.defaultSettings);
        }
    }

    async getSettings(): Promise<SystemSettings> {
        const settings = await this.settingsRepository.find();
        if (settings.length > 0) {
            // Map entity to model if needed, but structure is similar
            return settings[0];
        }
        return this.defaultSettings as SystemSettings;
    }

    async updateSettings(newSettings: UpdateSettingsDto): Promise<SystemSettings> {
        const existing = await this.settingsRepository.find();
        let settingsToUpdate: Settings;

        if (existing.length > 0) {
            settingsToUpdate = existing[0];
        } else {
            settingsToUpdate = this.settingsRepository.create(this.defaultSettings);
        }

        Object.assign(settingsToUpdate, newSettings);
        return this.settingsRepository.save(settingsToUpdate);
    }
}

