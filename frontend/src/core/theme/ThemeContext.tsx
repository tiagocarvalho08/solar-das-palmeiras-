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
    logoUrl?: string; // Optional
    menuItems: MenuItem[];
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
    menuItems: [
        { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
        { label: 'Tasks', path: '/tasks', icon: 'CheckSquare' },
        { label: 'Customers', path: '/customers', icon: 'Users' },
        { label: 'Settings', path: '/settings', icon: 'Settings' },
    ]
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
            const response = await fetch('http://localhost:3000/api/settings');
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

    const applyTheme = (settings: SystemSettings) => {
        document.title = settings.title;
        // Set CSS variable for primary color if we were using it in CSS
        // For Tailwind, we might need a different approach or dynamic style tag
        // Here is a simple dynamic style injection for primary color override classes
        const styleId = 'dynamic-theme';
        let styleTag = document.getElementById(styleId);
        if (!styleTag) {
            styleTag = document.createElement('style');
            styleTag.id = styleId;
            document.head.appendChild(styleTag);
        }

        // Simple way to override tailwind colors dynamically
        // In a real app we might use CSS variables with Tailwind
        styleTag.innerHTML = `
      :root {
        --primary-color: ${settings.primaryColor};
        --input-bg-color: ${settings.inputBackgroundColor || '#ffffff'};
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
        border: 2px solid var(--input-bg-color); /* Padding effect */
      }
      ::-webkit-scrollbar-thumb:hover {
        opacity: 0.8;
      }
      ::-webkit-scrollbar-corner {
        background: var(--input-bg-color);
      }
    `;
    };

    const updateSettings = async (newSettings: Partial<SystemSettings>) => {
        try {
            const merged = { ...settings, ...newSettings };
            const response = await fetch('http://localhost:3000/api/settings', {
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
