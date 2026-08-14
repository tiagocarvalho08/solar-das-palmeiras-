import React, { forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    description?: string;
    error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(({
    className,
    label,
    description,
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
            {description && (
                <p className="text-sm text-gray-500 mb-2">{description}</p>
            )}
            <textarea
                ref={ref}
                className={twMerge(
                    "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]/20 focus:border-[var(--primary-color)] transition-all",
                    "placeholder:text-gray-400 disabled:bg-gray-100 disabled:text-gray-500",
                    error && "border-red-500 focus:border-red-500 focus:ring-red-200",
                    className
                )}
                style={{
                    backgroundColor: 'var(--input-bg-color, white)',
                    minHeight: '80px',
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

TextArea.displayName = 'TextArea';
