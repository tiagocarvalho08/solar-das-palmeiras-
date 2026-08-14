export type ConfigType = 'boolean' | 'date' | 'color' | 'email' | 'money' | 'text' | 'number' | 'select' | 'multiselect' | 'password' | 'textarea';

export interface ConfigItem {
    key: string;
    type: ConfigType;
    labelI18nKey: string;
    descriptionI18nKey?: string;
    defaultValue?: string;
    options?: string[];
    value?: string; // Effective value from backend
    scope?: 'GLOBAL' | 'USER';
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
    items?: ConfigItem[]; // Optional in list view, present in detail
}
