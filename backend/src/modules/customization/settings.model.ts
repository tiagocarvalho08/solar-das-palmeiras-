export class MenuItem {
    id?: string;
    label: string;
    path: string;
    icon: string;
    order?: number;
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
