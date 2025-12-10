import React from 'react';
import { twMerge } from 'tailwind-merge';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, className, padding = 'md' }) => {
    const paddingClass = {
        none: '',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8'
    }[padding];

    return (
        <div
            className={twMerge("bg-white rounded-xl shadow-sm border border-gray-100", paddingClass, className)}
            style={{ color: 'var(--text-main)' }}
        >
            {children}
        </div>
    );
};
