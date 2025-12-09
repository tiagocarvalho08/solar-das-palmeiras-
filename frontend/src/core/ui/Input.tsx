import React, { forwardRef } from 'react';

import { twMerge } from 'tailwind-merge';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
    className,
    label,
    error,
    style,
    ...props
}, ref) => {
    return (
        <div className="w-full">
            {label && (
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label}
                </label>
            )}
            <input
                ref={ref}
                className={twMerge(
                    "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]/20 focus:border-[var(--primary-color)] transition-all",
                    "placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-500",
                    error && "border-red-500 focus:border-red-500 focus:ring-red-200",
                    className
                )}
                style={{
                    backgroundColor: 'var(--input-bg-color, white)',
                    borderColor: 'var(--primary-color) 0.5', // Just an idea, but border usually stays gray
                    ...style
                }}
                {...props}
            />
            {error && (
                <p className="mt-1 text-xs text-red-500">{error}</p>
            )}
        </div>
    );
});

Input.displayName = 'Input';
