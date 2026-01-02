import React from 'react';
import { twMerge } from 'tailwind-merge';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ children, className, padding = 'md', ...props }) => {
    const paddingClass = {
        none: '',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8'
    }[padding];

    return (
        <div
            {...props}
            className={twMerge("rounded-xl shadow-md hover:shadow-lg transition-all duration-300 border border-gray-100", paddingClass, className)}
            style={{
                backgroundColor: 'var(--secondary-color, #ffffff)',
                color: 'var(--text-main)'
            }}
        >
            {children}
        </div>
    );
};
