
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
            { label: 'Dashboard', path: '/', icon: 'LayoutDashboard', order: 0 } as any,
            { label: 'Tasks', path: '/tasks', icon: 'CheckSquare', order: 1 } as any,
            { label: 'Customers', path: '/customers', icon: 'Users', order: 2 } as any,
            { label: 'Settings', path: '/settings', icon: 'Settings', order: 3 } as any,
            { label: 'DB Editor', path: '/db-editor', icon: 'Database', order: 4 } as any,
        ],
    };

    async onModuleInit() {
        // Ensure default settings exist
        const count = await this.settingsRepository.count();
        if (count === 0) {
            await this.settingsRepository.save(this.defaultSettings);
        } else {
            // Basic migration check: if items are empty (due to schema change from jsonb to relation), seed them
            const settings = await this.settingsRepository.findOne({ where: {}, relations: ['menuItems'] });
            if (settings && settings.menuItems && settings.menuItems.length === 0) {
                settings.menuItems = this.defaultSettings.menuItems as any;
                await this.settingsRepository.save(settings);
            }
        }
    }

    async getSettings(): Promise<SystemSettings> {
        const settings = await this.settingsRepository.find({
            relations: ['menuItems'],
            order: {
                menuItems: {
                    order: 'ASC'
                }
            }
        });

        if (settings.length > 0) {
            return settings[0] as unknown as SystemSettings;
        }
        return this.defaultSettings as SystemSettings;
    }

    async updateSettings(newSettings: UpdateSettingsDto): Promise<SystemSettings> {
        const existing = await this.settingsRepository.find({ relations: ['menuItems'] });
        let settingsToUpdate: Settings;

        if (existing.length > 0) {
            settingsToUpdate = existing[0];
        } else {
            settingsToUpdate = this.settingsRepository.create(this.defaultSettings);
        }

        // Handle simple fields
        if (newSettings.title) settingsToUpdate.title = newSettings.title;
        if (newSettings.primaryColor) settingsToUpdate.primaryColor = newSettings.primaryColor;
        if (newSettings.inputBackgroundColor) settingsToUpdate.inputBackgroundColor = newSettings.inputBackgroundColor;
        if (newSettings.logoUrl) settingsToUpdate.logoUrl = newSettings.logoUrl;

        // Advanced Customization
        if (newSettings.tertiaryColor) settingsToUpdate.tertiaryColor = newSettings.tertiaryColor;
        if (newSettings.titleFontFamily) settingsToUpdate.titleFontFamily = newSettings.titleFontFamily;
        if (newSettings.titleFontSize) settingsToUpdate.titleFontSize = newSettings.titleFontSize;
        if (newSettings.subtitleFontFamily) settingsToUpdate.subtitleFontFamily = newSettings.subtitleFontFamily;
        if (newSettings.subtitleFontSize) settingsToUpdate.subtitleFontSize = newSettings.subtitleFontSize;
        if (newSettings.generalFontFamily) settingsToUpdate.generalFontFamily = newSettings.generalFontFamily;
        if (newSettings.generalFontSize) settingsToUpdate.generalFontSize = newSettings.generalFontSize;
        if (newSettings.mainTextColor) settingsToUpdate.mainTextColor = newSettings.mainTextColor;
        if (newSettings.secondaryTextColor) settingsToUpdate.secondaryTextColor = newSettings.secondaryTextColor;

        // Handle menu items
        // Since we have cascade: true, we can assign the array. 
        // Ideally we should reconcile IDs but for simplicity we'll replace the list logic if provided.
        // TypeORM cascade with OneToMany can be tricky with replace vs update. 
        // A simple approach for this settings singleton is to trust the input.
        if (newSettings.menuItems) {
            settingsToUpdate.menuItems = newSettings.menuItems as any;
        }

        return this.settingsRepository.save(settingsToUpdate) as unknown as SystemSettings;
    }
}

