import React from 'react';

import { twMerge } from 'tailwind-merge';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
    size?: 'sm' | 'md' | 'lg';
    icon?: React.ReactNode;
    loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
    className,
    variant = 'primary',
    size = 'md',
    icon,
    loading,
    children,
    style,
    ...props
}) => {
    const baseStyles = "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none hover:-translate-y-0.5 hover:shadow-md";

    const variants = {
        primary: "text-white shadow-sm hover:opacity-95 active:scale-95", // Color handled by style prop or default
        secondary: "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200",
        danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500",
        ghost: "text-gray-600 hover:bg-gray-100 hover:text-gray-900 shadow-none hover:shadow-sm",
        outline: "bg-transparent text-foreground border border-input hover:bg-accent hover:text-accent-foreground",
    };

    const sizes = {
        sm: "px-3 py-1.5 text-sm gap-1.5",
        md: "px-4 py-2 text-sm gap-2",
        lg: "px-6 py-3 text-base gap-2.5",
    };

    // If primary, we use a CSS variable for background color to support dynamic theming
    const dynamicStyle = variant === 'primary'
        ? { backgroundColor: 'var(--primary-color, #2563eb)', ...style }
        : style;

    return (
        <button
            className={twMerge(baseStyles, variants[variant], sizes[size], className)}
            style={dynamicStyle}
            disabled={loading || props.disabled}
            {...props}
        >
            {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
                icon && <span className="flex-shrink-0 text-current">{icon}</span>
            )}
            {children}
        </button>
    );
};
