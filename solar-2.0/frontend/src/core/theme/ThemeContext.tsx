import React, { createContext, useContext, useEffect, useState } from 'react';

export interface MenuItem {
    id?: string;
    label: string;
    path: string;
    icon: string;
    order?: number;
}

export interface SystemSettings {
    title: string;
    primaryColor: string;
    inputBackgroundColor?: string;
    tertiaryColor?: string;
    secondaryColor?: string; // New: Background for Cards, Modals, Tables, Tabs
    titleFontFamily?: string;
    titleFontSize?: string;
    subtitleFontFamily?: string;
    subtitleFontSize?: string;
    generalFontFamily?: string;
    generalFontSize?: string;
    mainTextColor?: string;
    allowedApiTestEnvironments?: string | string[];
    imagesDirectory: string;
    secondaryTextColor?: string;
    backgroundColor?: string; // Platform background color
    sectionTextColor?: string; // Section header text color
    sectionHeaderColor?: string; // Section header background color
    logoUrl?: string; // Optional
    menuItems: MenuItem[];
    loginPageVersion?: string;
    topbarColor?: string;
}

interface ThemeContextType {
    settings: SystemSettings;
    updateSettings: (newSettings: Partial<SystemSettings>) => Promise<void>;
    loading: boolean;
}

const defaultSettings: SystemSettings = {
    title: 'Platform',
    primaryColor: '#2563eb', // blue-600
    inputBackgroundColor: '#ffffff',
    tertiaryColor: '#10b981',
    secondaryColor: '#ffffff',
    titleFontFamily: 'Inter',
    titleFontSize: '1.5rem',
    subtitleFontFamily: 'Inter',
    subtitleFontSize: '1rem',
    generalFontFamily: 'Inter',
    generalFontSize: '0.875rem',
    mainTextColor: '#111827',
    allowedApiTestEnvironments: '',
    imagesDirectory: '',
    secondaryTextColor: '#6b7280',
    backgroundColor: '#1f2937', // gray-800
    sectionTextColor: '#ffffff', // white
    sectionHeaderColor: '#2563eb', // blue-600
    menuItems: [
        { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
        { label: 'Tasks', path: '/tasks', icon: 'CheckSquare' },
        { label: 'Customers', path: '/customers', icon: 'Users' },
        { label: 'Editor de Banco', path: '/dbeditor', icon: 'Database' },
        { label: 'Auditoria', path: '/audit', icon: 'FileText' },
        { label: 'Configurações', path: '/configuration', icon: 'Sliders' },
        { label: 'Settings', path: '/settings', icon: 'Settings' },
    ],
    loginPageVersion: 'V1',
    topbarColor: '#ffffff'
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<SystemSettings>(defaultSettings);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const response = await fetch('/api/v1/settings');
            if (response.ok) {
                const data = await response.json();
                setSettings(data);
                applyTheme(data);
            }
        } catch (error) {
            console.error('Failed to fetch settings:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadGoogleFont = (fontFamily: string) => {
        if (!fontFamily || ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy'].includes(fontFamily.toLowerCase())) {
            return;
        }

        const linkId = `google-font-${fontFamily.replace(/\s+/g, '-').toLowerCase()}`;
        if (!document.getElementById(linkId)) {
            const link = document.createElement('link');
            link.id = linkId;
            link.rel = 'stylesheet';
            link.href = `https://fonts.googleapis.com/css2?family=${fontFamily.replace(/\s+/g, '+')}:wght@400;500;600;700&display=swap`;
            document.head.appendChild(link);
        }
    };

    const applyTheme = (settings: SystemSettings) => {
        document.title = settings.title;

        // Load fonts if they are not generic system fonts
        if (settings.titleFontFamily) loadGoogleFont(settings.titleFontFamily);
        if (settings.subtitleFontFamily) loadGoogleFont(settings.subtitleFontFamily);
        if (settings.generalFontFamily) loadGoogleFont(settings.generalFontFamily);

        const styleId = 'dynamic-theme';
        let styleTag = document.getElementById(styleId);
        if (!styleTag) {
            styleTag = document.createElement('style');
            styleTag.id = styleId;
            document.head.appendChild(styleTag);
        }

        const quoteFont = (fontFamily: string) => {
            const generics = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy'];
            if (!fontFamily) return 'sans-serif';
            if (generics.includes(fontFamily.toLowerCase())) return fontFamily;
            return `'${fontFamily}'`;
        };

        const hexToRgb = (hex: string) => {
            const r = parseInt(hex.slice(1, 3), 16);
            const g = parseInt(hex.slice(3, 5), 16);
            const b = parseInt(hex.slice(5, 7), 16);
            return `${r}, ${g}, ${b}`;
        };

        styleTag.innerHTML = `
      :root {
        --primary-color: ${settings.primaryColor};
        --primary-rgb: ${hexToRgb(settings.primaryColor || '#2563eb')};
        --input-bg-color: ${settings.inputBackgroundColor || '#ffffff'};
        --tertiary-color: ${settings.tertiaryColor || '#10b981'};
        --secondary-color: ${settings.secondaryColor || '#ffffff'};
        --background-color: ${settings.backgroundColor || '#1f2937'};
        --section-text-color: ${settings.sectionTextColor || '#ffffff'};
        --section-header-color: ${settings.sectionHeaderColor || 'var(--primary-color)'};
        --topbar-color: ${settings.topbarColor || '#ffffff'};
        --font-title: ${quoteFont(settings.titleFontFamily || 'Inter')}, sans-serif;
        --size-title: ${settings.titleFontSize || '1.5rem'};
        --font-subtitle: ${quoteFont(settings.subtitleFontFamily || 'Inter')}, sans-serif;
        --size-subtitle: ${settings.subtitleFontSize || '1rem'};
        --font-general: ${quoteFont(settings.generalFontFamily || 'Inter')}, sans-serif;
        --size-general: ${settings.generalFontSize || '0.875rem'};
        --text-main: ${settings.mainTextColor || '#111827'};
        --text-secondary: ${settings.secondaryTextColor || '#6b7280'};
      }
      .bg-primary { background-color: var(--primary-color) !important; }
      .text-primary { color: var(--primary-color) !important; }
      .border-primary { border-color: var(--primary-color) !important; }

      /* Custom Scrollbar */
      ::-webkit-scrollbar {
        width: 10px;
        height: 10px;
      }
      ::-webkit-scrollbar-track {
        background: var(--input-bg-color);
      }
      ::-webkit-scrollbar-thumb {
        background: var(--primary-color);
        border-radius: 5px;
        border: 2px solid var(--input-bg-color);
      }
      ::-webkit-scrollbar-thumb:hover {
        opacity: 0.8;
      }
      ::-webkit-scrollbar-corner {
        background: var(--input-bg-color);
      }
      
      h1, .page-title {
        font-family: var(--font-title);
        font-size: var(--size-title);
        color: var(--text-main);
      }
      h2, h3, h4, h5, h6, .page-subtitle {
        font-family: var(--font-subtitle);
        font-size: var(--size-subtitle);
        color: var(--text-secondary);
      }
      /* Apply General Font to everything else */
      body, p, span, div, input, button, select, textarea, label, a, li, td, th {
        font-family: var(--font-general);
        color: var(--text-main);
      }
      /* But respect specific overrides if needed, though cascading handles most */
      body {
         font-size: var(--size-general);
         background-color: var(--background-color);
      }
    `;
    };

    const updateSettings = async (newSettings: Partial<SystemSettings>) => {
        try {
            const merged = { ...settings, ...newSettings };
            const response = await fetch('/api/v1/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(merged),
            });

            if (response.ok) {
                const updated = await response.json();
                setSettings(updated);
                applyTheme(updated);
            }
        } catch (error) {
            console.error('Failed to update settings:', error);
            throw error;
        }
    };

    return (
        <ThemeContext.Provider value={{ settings, updateSettings, loading }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
