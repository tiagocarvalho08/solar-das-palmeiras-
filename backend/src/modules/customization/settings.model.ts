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
    inputBackgroundColor?: string;
    tertiaryColor?: string;
    secondaryColor?: string; // New field
    titleFontFamily?: string;
    titleFontSize?: string;
    subtitleFontFamily?: string;
    subtitleFontSize?: string;
    generalFontFamily?: string; // New field
    generalFontSize?: string;   // New field
    mainTextColor?: string;
    secondaryTextColor?: string;
    logoUrl?: string; // Optional
    allowedApiTestEnvironments?: string[];
    menuItems: MenuItem[];
}

export class UpdateSettingsDto {
    title?: string;
    primaryColor?: string;
    inputBackgroundColor?: string;
    tertiaryColor?: string;
    secondaryColor?: string; // New field
    titleFontFamily?: string;
    titleFontSize?: string;
    subtitleFontFamily?: string;
    subtitleFontSize?: string;
    generalFontFamily?: string; // New field
    generalFontSize?: string;   // New field
    mainTextColor?: string;
    secondaryTextColor?: string;
    logoUrl?: string;
    allowedApiTestEnvironments?: string[];
    menuItems?: MenuItem[];
}
