
import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Settings } from './settings.entity';
import { SystemSettings, UpdateSettingsDto } from './settings.model';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CustomizationService implements OnModuleInit {
    constructor(
        @InjectRepository(Settings)
        private settingsRepository: Repository<Settings>,
        private auditService: AuditService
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
            // Seed missing menu items (SIMPLE MIGRATION)
            const settings = await this.settingsRepository.findOne({ where: {}, relations: ['menuItems'] });
            if (settings) {
                // Check if Audit exists
                const hasAudit = settings.menuItems?.some(item => item.path === '/audit');
                if (!hasAudit) {
                    // Update settings by adding Audit item
                    // Note: We need to ensure we don't duplicate logic unnecessarily, but for this dev phase it's fine.
                    // Ideally we should use a proper migration script.
                    // We modify the defaultSettings.menuItems to include what we want, then append.
                    const auditItem = { label: 'Audit', path: '/audit', icon: 'ClipboardList', order: 5 };

                    if (!settings.menuItems) settings.menuItems = [];

                    // We need to cast to any or use MenuItem entity construction if strictly typed.
                    // Since we treat it as generic object in defaultSettings, we try to push it.
                    // BUT menuItems is a relation. Pushing to it and saving parent works with cascade.
                    (settings.menuItems as any[]).push(auditItem);

                    await this.settingsRepository.save(settings);
                }

                // Check if Address Master exists
                const hasAddressMaster = settings.menuItems?.some(item => item.path === '/address-master');
                if (!hasAddressMaster) {
                    const addressItem = { label: 'Correios DB', path: '/address-master', icon: 'MapPin', order: 6 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(addressItem);
                    await this.settingsRepository.save(settings);
                }

                // Check if Cost Center exists
                const hasCostCenter = settings.menuItems?.some(item => item.path === '/cost-centers');
                if (!hasCostCenter) {
                    const ccItem = { label: 'Cost Centers', path: '/cost-centers', icon: 'DollarSign', order: 7 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(ccItem);
                    await this.settingsRepository.save(settings);
                }

                // Check if Organizational Unit exists
                const hasOrgUnit = settings.menuItems?.some(item => item.path === '/organizational-units');
                if (!hasOrgUnit) {
                    const ouItem = { label: 'Org. Units', path: '/organizational-units', icon: 'Network', order: 8 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(ouItem);
                    await this.settingsRepository.save(settings);
                }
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
        let oldSettings: any = null;

        if (existing.length > 0) {
            settingsToUpdate = existing[0];
            // Clone for audit comparison
            oldSettings = JSON.parse(JSON.stringify(settingsToUpdate));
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
        if (newSettings.secondaryColor) settingsToUpdate.secondaryColor = newSettings.secondaryColor;
        if (newSettings.titleFontFamily) settingsToUpdate.titleFontFamily = newSettings.titleFontFamily;
        if (newSettings.titleFontSize) settingsToUpdate.titleFontSize = newSettings.titleFontSize;
        if (newSettings.subtitleFontFamily) settingsToUpdate.subtitleFontFamily = newSettings.subtitleFontFamily;
        if (newSettings.subtitleFontSize) settingsToUpdate.subtitleFontSize = newSettings.subtitleFontSize;
        if (newSettings.generalFontFamily) settingsToUpdate.generalFontFamily = newSettings.generalFontFamily;
        if (newSettings.generalFontSize) settingsToUpdate.generalFontSize = newSettings.generalFontSize;
        if (newSettings.mainTextColor) settingsToUpdate.mainTextColor = newSettings.mainTextColor;
        if (newSettings.secondaryTextColor) settingsToUpdate.secondaryTextColor = newSettings.secondaryTextColor;

        // Handle menu items
        if (newSettings.menuItems) {
            settingsToUpdate.menuItems = newSettings.menuItems as any;
        }

        const saved = await this.settingsRepository.save(settingsToUpdate);

        // Manual Audit
        if (oldSettings) {
            // Re-fetch to get complete new state (including IDs if new items were added)
            // Or just use 'saved'. 'saved' has the new structure.
            // We need to be careful about comparison.
            await this.auditService.logDataChange(
                'settings',
                saved.id,
                'UPDATE',
                oldSettings,
                saved,
                { id: 'system' }
            );
        }

        return saved as unknown as SystemSettings;
    }
}

