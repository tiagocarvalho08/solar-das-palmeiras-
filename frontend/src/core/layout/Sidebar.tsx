import React from 'react';
import { NavLink } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from '../theme/ThemeContext';

interface SidebarProps {
    isOpen: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen }) => {
    const { settings } = useTheme();

    // Helper to dynamically get icon component
    const getIcon = (iconName: string) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const IconComponent = (Icons as any)[iconName];
        return IconComponent ? IconComponent : Icons.Circle;
    };

    return (
        <aside
            className={clsx(
                "fixed left-0 top-16 bottom-0 bg-white border-r border-gray-200 transition-all duration-300 z-10 overflow-y-auto",
                isOpen ? "w-64" : "w-0 lg:w-20"
            )}
        >
            <nav className="p-4 space-y-2 text-sm"> {/* text-sm added for cleaner look with more items */}
                {settings.menuItems.map((item) => {
                    const Icon = getIcon(item.icon);

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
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
                                "font-medium whitespace-nowrap transition-opacity duration-200",
                                isOpen ? "opacity-100" : "opacity-0 lg:opacity-0 lg:hidden"
                            )}>
                                {item.label}
                            </span>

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
