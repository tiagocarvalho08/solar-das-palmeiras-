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
    titleFontFamily?: string;
    titleFontSize?: string;
    subtitleFontFamily?: string;
    subtitleFontSize?: string;
    mainTextColor?: string;
    secondaryTextColor?: string;
    logoUrl?: string; // Optional
    menuItems: MenuItem[];
}

export class UpdateSettingsDto {
    title?: string;
    primaryColor?: string;
    inputBackgroundColor?: string;
    tertiaryColor?: string;
    titleFontFamily?: string;
    titleFontSize?: string;
    subtitleFontFamily?: string;
    subtitleFontSize?: string;
    mainTextColor?: string;
    secondaryTextColor?: string;
    logoUrl?: string;
    menuItems?: MenuItem[];
}
