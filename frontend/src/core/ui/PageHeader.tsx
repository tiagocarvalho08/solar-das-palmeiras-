import React from 'react';
import { ChevronLeft } from 'lucide-react';

interface PageHeaderProps {
    title: React.ReactNode;
    subtitle?: string;
    action?: React.ReactNode;
    onBack?: () => void;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action, onBack }) => {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div className="flex items-start gap-3">
                {onBack && (
                    <button
                        onClick={onBack}
                        className="mt-1 p-1 hover:bg-gray-100 rounded-md transition-colors"
                        title="Voltar"
                    >
                        <ChevronLeft size={24} className="text-gray-600" />
                    </button>
                )}
                <div>
                    <h1 className="font-bold text-gray-900 leading-tight page-title" style={{ fontFamily: 'var(--font-title)', fontSize: 'var(--size-title)', color: 'var(--text-main)' }}>
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="mt-1 text-gray-500 page-subtitle" style={{ fontFamily: 'var(--font-subtitle)', fontSize: 'var(--size-subtitle)', color: 'var(--text-secondary)' }}>
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action && (
                <div className="flex-shrink-0">
                    {action}
                </div>
            )}
        </div>
    );
};
