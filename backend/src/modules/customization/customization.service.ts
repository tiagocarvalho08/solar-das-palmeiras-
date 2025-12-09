import { Injectable } from '@nestjs/common';
import { SystemSettings, UpdateSettingsDto } from './settings.model';

@Injectable()
export class CustomizationService {
    private settings: SystemSettings = {
        title: 'Platform',
        primaryColor: '#2563eb', // blue-600
        inputBackgroundColor: '#ffffff', // Default white
        menuItems: [
            { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
            { label: 'Tasks', path: '/tasks', icon: 'CheckSquare' },
            { label: 'Customers', path: '/customers', icon: 'Users' },
            { label: 'Settings', path: '/settings', icon: 'Settings' },
        ],
    };

    getSettings(): SystemSettings {
        return this.settings;
    }

    updateSettings(updateSettingsDto: UpdateSettingsDto): SystemSettings {
        this.settings = { ...this.settings, ...updateSettingsDto };
        return this.settings;
    }
}
