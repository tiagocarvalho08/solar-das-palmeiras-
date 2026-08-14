
import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Settings } from './settings.entity';
import { MenuItem } from './menu-item.entity';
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
            // { label: 'Dashboard', path: '/', icon: 'LayoutDashboard', order: 0 } as any,
            // { label: 'Tasks', path: '/tasks', icon: 'CheckSquare', order: 1 } as any,
            { label: 'Configurações', path: '/configuration', icon: 'Sliders', order: 0 } as any,
            { label: 'Settings', path: '/settings', icon: 'Settings', order: 1 } as any,
            { label: 'DB Editor', path: '/db-editor', icon: 'Database', order: 2 } as any,
            { label: 'Auditoria', path: '/audit', icon: 'FileText', order: 3 } as any,
            { label: 'Correios DB', path: '/address-master', icon: 'MapPin', order: 4 } as any,
            { label: 'Centros de Custo', path: '/cost-centers', icon: 'DollarSign', order: 5 } as any,
            { label: 'Unidades Org.', path: '/organizational-units', icon: 'Network', order: 6 } as any,
            { label: 'Usuários', path: '/admin/users', icon: 'Users', order: 7 } as any,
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

                // Check if Hierarchy exists (NEW)
                const hasHierarchy = settings.menuItems?.some(item => item.path === '/hierarchy');
                if (!hasHierarchy) {
                    const hierarchyItem = { label: 'Hierarquia', path: '/hierarchy', icon: 'Network', order: 9 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(hierarchyItem);
                    await this.settingsRepository.save(settings);
                }

                // Check if Notifications exists (NEW)
                const hasNotifications = settings.menuItems?.some(item => item.path === '/notifications');
                if (!hasNotifications) {
                    const notifItem = { label: 'Notificações', path: '/notifications', icon: 'Bell', order: 10 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(notifItem);
                    await this.settingsRepository.save(settings);
                }

                // Check if Positions exists (NEW)
                const hasPositions = settings.menuItems?.some(item => item.path === '/positions');
                if (!hasPositions) {
                    const posItem = { label: 'Cargos', path: '/positions', icon: 'Briefcase', order: 11 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(posItem);
                    await this.settingsRepository.save(settings);
                }

                // Check if Portal exists (NEW)
                const hasPortal = settings.menuItems?.some(item => item.path === '/portal');
                if (!hasPortal) {
                    const portalItem = { label: 'Portal', path: '/portal', icon: 'Globe', order: 12 };
                    if (!settings.menuItems) settings.menuItems = [];
                    (settings.menuItems as any[]).push(portalItem);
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
            // Clone seguro para auditoria (evita referência circular MenuItem↔Settings)
            oldSettings = {
                ...settingsToUpdate,
                menuItems: settingsToUpdate.menuItems?.map(({ settings, ...rest }) => rest),
            };
        } else {
            settingsToUpdate = this.settingsRepository.create(this.defaultSettings);
        }

        // Handle simple fields
        if (newSettings.title !== undefined) settingsToUpdate.title = newSettings.title;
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
        if (newSettings.backgroundColor) settingsToUpdate.backgroundColor = newSettings.backgroundColor;
        if (newSettings.sectionTextColor) settingsToUpdate.sectionTextColor = newSettings.sectionTextColor;
        if (newSettings.sectionHeaderColor) settingsToUpdate.sectionHeaderColor = newSettings.sectionHeaderColor;
        if (newSettings.allowedApiTestEnvironments) settingsToUpdate.allowedApiTestEnvironments = newSettings.allowedApiTestEnvironments;
        if (newSettings.imagesDirectory !== undefined) settingsToUpdate.imagesDirectory = newSettings.imagesDirectory;
        if (newSettings.loginPageVersion !== undefined) settingsToUpdate.loginPageVersion = newSettings.loginPageVersion;
        if (newSettings.loginImagesDir !== undefined) settingsToUpdate.loginImagesDir = newSettings.loginImagesDir;

        // Handle menu items
        if (newSettings.menuItems) {
            // Explicitly map and link parent to ensure new items are created correctly
            settingsToUpdate.menuItems = newSettings.menuItems.map(item => {
                const menuItem = new MenuItem();
                if (item.id) menuItem.id = item.id;
                menuItem.label = item.label;
                menuItem.path = item.path;
                menuItem.icon = item.icon;
                menuItem.order = item.order as number || 0;
                // NÃO atribuir menuItem.settings aqui — cascade:true já vincula automaticamente
                return menuItem;
            });
        }

        console.log('Saving settings with menu items count:', settingsToUpdate.menuItems?.length);

        const saved = await this.settingsRepository.save(settingsToUpdate);
        console.log('Saved settings ID:', saved.id);

        // Manual Audit (clone seguro para evitar referência circular)
        if (oldSettings) {
            const newSettingsClone = {
                ...saved,
                menuItems: saved.menuItems?.map(({ settings, ...rest }) => rest),
            };
            await this.auditService.logDataChange(
                'settings',
                saved.id,
                'UPDATE',
                oldSettings,
                newSettingsClone,
                { id: 'system' }
            );
        }

        // Reload from DB to ensure we have the full object with all relations and IDs
        // This is crucial for the frontend to update immediately without a refresh
        const refreshedSettings = await this.settingsRepository.findOne({
            where: { id: saved.id },
            relations: ['menuItems'],
            order: {
                menuItems: {
                    order: 'ASC'
                }
            }
        });

        return refreshedSettings as unknown as SystemSettings;
    }
}

