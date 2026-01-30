import React from 'react';

interface SectionProps {
    title: string;
    children: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
}

export const Section: React.FC<SectionProps> = ({ title, children, action, className = '' }) => {
    return (
        <div
            className={`rounded-xl shadow-md border transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${className}`}
            style={{ borderColor: 'var(--tertiary-color, #e5e7eb)' }}
        >
            <div
                className="px-6 py-3 flex items-center justify-between rounded-t-xl"
                style={{ backgroundColor: 'var(--section-header-color, var(--primary-color))' }}
            >
                <h2
                    className="text-lg font-semibold"
                    style={{ color: 'var(--section-text-color, #ffffff)' }}
                >
                    {title}
                </h2>
                {action && <div>{action}</div>}
            </div>
            <div
                className="p-6 rounded-b-xl"
                style={{ backgroundColor: 'var(--secondary-color, #ffffff)' }}
            >
                {children}
            </div>
        </div>
    );
};
