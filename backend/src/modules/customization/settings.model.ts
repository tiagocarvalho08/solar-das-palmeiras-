export class MenuItem {
    label: string;
    path: string;
    icon: string; // Storing icon name as string (e.g., 'LayoutDashboard')
}

export class SystemSettings {
    title: string;
    primaryColor: string;
    inputBackgroundColor?: string; // New field
    logoUrl?: string; // Optional
    menuItems: MenuItem[];
}

export class UpdateSettingsDto {
    title?: string;
    primaryColor?: string;
    inputBackgroundColor?: string; // New field
    logoUrl?: string;
    menuItems?: MenuItem[];
}
