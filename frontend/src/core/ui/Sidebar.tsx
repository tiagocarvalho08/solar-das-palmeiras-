import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from '../theme/ThemeContext';
import modulesConfig from '../../modules.config.json';
import { useAuth } from '../../modules/auth/context/AuthContext';
import { menuApi } from '../../modules/permissions/api/menuApi';
import type { MenuItem } from '../theme/ThemeContext';

const modulePathMap: Record<string, string> = {
    '/admin/salespilot': 'SalesPilotModule',
    '/ai-agents': 'AiAgentsModule',
    '/kanban': 'KanbanModule',
    '/blog': 'BlogModule',
    '/portal': 'PortalModule',
    '/dumont': 'DumontModule',
    '/settings': 'CustomizationModule'
};

interface SidebarProps {
    isOpen: boolean;
    onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
    const { settings } = useTheme();
    const { isAuthenticated } = useAuth();
    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

    useEffect(() => {
        const loadUserMenu = async () => {
            try {
                const data = await menuApi.getMyMenu();
                if (data && data.length > 0) {
                    setMenuItems(data as MenuItem[]);
                } else {
                    setMenuItems(settings.menuItems || []);
                }
            } catch (error) {
                console.error('Failed to load personalized menu:', error);
                setMenuItems(settings.menuItems || []);
            }
        };

        if (isAuthenticated) {
            loadUserMenu();
        } else {
            setMenuItems(settings.menuItems || []);
        }
    }, [isAuthenticated, settings.menuItems]);

    // Helper to dynamically get icon component
    const getIcon = (iconName: string) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const IconComponent = (Icons as any)[iconName];
        return IconComponent ? IconComponent : Icons.Circle;
    };

    const handleLinkClick = () => {
        // Close sidebar on mobile when a link is clicked
        if (window.innerWidth < 1024 && onClose) {
            onClose();
        }
    };

    return (
        <aside
            className={clsx(
                "fixed left-0 top-16 bottom-0 bg-white border-r border-gray-200 transition-all duration-300 overflow-y-auto",
                // Mobile: z-30 (above backdrop), always 0-width if closed, 64-width if open
                // Desktop: z-10, 20-width (mini) or 64-width (full)
                "z-30 lg:z-10",
                isOpen ? "w-64 translate-x-0" : "w-64 -translate-x-full lg:translate-x-0 lg:w-20"
            )}
        >
            <nav className="p-4 space-y-2 text-sm"> {/* text-sm added for cleaner look with more items */}
                {Array.isArray(menuItems) && menuItems.filter(item => {
                    const moduleName = Object.entries(modulePathMap).find(([path]) => item.path.startsWith(path))?.[1];
                    if (moduleName && modulesConfig.modules[moduleName as keyof typeof modulesConfig.modules] === false) {
                        return false;
                    }
                    return true;
                }).map((item) => {
                    const Icon = getIcon(item.icon);

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={handleLinkClick}
                            className={({ isActive }) => clsx(
                                "flex items-center gap-3 p-3 rounded-lg transition-all group",
                                isActive
                                    ? "bg-blue-50 text-blue-600" // Note: This blue-600 is hardcoded in Tailwind classes, might need dynamic style for perfect match
                                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                            )}
                            style={({ isActive }) => isActive ? { color: settings.primaryColor, backgroundColor: `${settings.primaryColor}10` } : {}}
                        >
                            <Icon size={22} className="min-w-[22px]" />
                            <span className={clsx(
                                "font-medium whitespace-nowrap transition-opacity duration-200", // On mobile, if open, show text. On Desktop, show text only if full.
                                isOpen ? "opacity-100 lg:opacity-100 lg:block" : "lg:opacity-0 lg:hidden" // Show if open 
                            )}>
                                {item.label}
                            </span>

                            {/* Tooltip for Mini Sidebar (Desktop only) */}
                            {!isOpen && (
                                <div className="hidden lg:block absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                                    {item.label}
                                </div>
                            )}
                        </NavLink>
                    );
                })}
            </nav>
        </aside>
    );
};
