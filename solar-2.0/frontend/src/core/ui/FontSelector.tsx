import React from 'react';
import { Select } from './Select';

export const FONT_OPTIONS = [
    { value: 'Inter', label: 'Inter' },
    { value: 'Roboto', label: 'Roboto' },
    { value: 'Open Sans', label: 'Open Sans' },
    { value: 'Lato', label: 'Lato' },
    { value: 'Montserrat', label: 'Montserrat' },
    { value: 'Poppins', label: 'Poppins' },
    { value: 'Oswald', label: 'Oswald' },
    { value: 'Raleway', label: 'Raleway' },
    { value: 'Merriweather', label: 'Merriweather' },
    { value: 'Playfair Display', label: 'Playfair Display' },
    { value: 'Nunito', label: 'Nunito' },
    { value: 'Ubuntu', label: 'Ubuntu' },
];

// Helper para injetar a fonte no head (se não existir)
export const loadFont = (fontFamily: string) => {
    if (!fontFamily) return;
    const linkId = `font-${fontFamily.replace(/\s+/g, '-').toLowerCase()}`;
    if (!document.getElementById(linkId)) {
        const link = document.createElement('link');
        link.id = linkId;
        link.href = `https://fonts.googleapis.com/css2?family=${fontFamily.replace(/\s+/g, '+')}:wght@300;400;600;700&display=swap`;
        link.rel = 'stylesheet';
        document.head.appendChild(link);
    }
};

interface FontSelectorProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    label?: string;
}

export const FontSelector: React.FC<FontSelectorProps> = ({ value, onChange, className = '', label = 'Fonte' }) => {

    React.useEffect(() => {
        if (value) loadFont(value);
    }, [value]);

    return (
        <div className={className}>
            {label && <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>}
            <Select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                options={FONT_OPTIONS.map(opt => ({
                    value: opt.value,
                    label: opt.label,
                }))}
                className="w-full"
            />
            {value && (
                <div className="mt-1 p-2 border rounded bg-gray-50 text-center">
                    <span style={{ fontFamily: value, fontSize: '18px' }} className="text-gray-800">
                        The quick brown fox jumps over the lazy dog
                    </span>
                </div>
            )}
        </div>
    );
};
