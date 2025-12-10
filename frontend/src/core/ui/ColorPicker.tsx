import React from 'react';
import { Input } from './Input';

interface ColorPickerProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ label, value, onChange, className = '' }) => {
    return (
        <div className={className}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
            <div className="flex gap-2">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="h-10 w-12 p-1 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer bg-white dark:bg-gray-700 transition-colors hover:border-gray-400"
                />
                <Input
                    className="uppercase flex-1"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="#000000"
                />
            </div>
        </div>
    );
};
