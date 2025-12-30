import React from 'react';
import { twMerge } from 'tailwind-merge';

interface Tab {
    id: string;
    label: string;
}

interface TabsProps {
    tabs: Tab[];
    activeTab: string;
    onChange: (id: string) => void;
    className?: string;
}

export const Tabs: React.FC<TabsProps> = ({ tabs, activeTab, onChange, className }) => {
    return (
        <div
            className={twMerge("flex space-x-1 border-b border-gray-200", className)}
            style={{ backgroundColor: 'var(--secondary-color, transparent)' }}
        >
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => onChange(tab.id)}
                    type="button"
                    className={twMerge(
                        "px-4 py-2 font-medium text-sm transition-colors relative top-[1px] border-b-2 z-10",
                        activeTab === tab.id
                            ? "border-[var(--primary-color)] text-[var(--primary-color)]"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                    )}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
};
