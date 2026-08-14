import React, { forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';
import { Check } from 'lucide-react';

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: string;
    error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({
    className,
    label,
    error,
    id,
    checked,
    onChange,
    disabled,
    ...props
}, ref) => {
    // Generate random ID if none provided to link label
    const inputId = id || `checkbox-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <div className={twMerge("flex flex-col", className)}>
            <div className="flex items-center gap-2">
                <div className="relative flex items-center">
                    <input
                        type="checkbox"
                        ref={ref}
                        id={inputId}
                        checked={checked}
                        onChange={onChange}
                        disabled={disabled}
                        className="peer h-5 w-5 appearance-none rounded border border-slate-600 bg-slate-700/50 checked:bg-blue-600 checked:border-blue-600 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        {...props}
                    />
                    <Check
                        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity"
                        strokeWidth={3}
                    />
                </div>
                {label && (
                    <label
                        htmlFor={inputId}
                        className={twMerge(
                            "text-sm text-slate-300 cursor-pointer select-none",
                            disabled && "cursor-not-allowed opacity-50"
                        )}
                    >
                        {label}
                    </label>
                )}
            </div>
            {error && (
                <p className="mt-1 text-xs text-red-500 ml-7">{error}</p>
            )}
        </div>
    );
});

Checkbox.displayName = 'Checkbox';
