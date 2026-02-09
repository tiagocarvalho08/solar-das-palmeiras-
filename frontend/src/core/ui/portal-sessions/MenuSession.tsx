import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';

interface MenuLink {
    label: string;
    url: string;
}

interface MenuSessionProps {
    logoUrl?: string;
    links: MenuLink[];
    ctaText?: string;
    ctaLink?: string;
    bgColor?: string;
    textColor?: string;
    btnColor?: string;
    btnTextColor?: string;
    fontFamily?: string;
}

export const MenuSession: React.FC<MenuSessionProps> = ({
    logoUrl,
    links = [],
    ctaText,
    ctaLink,
    bgColor = '#ffffff',
    textColor = '#1f2937',
    btnColor = '#2563eb',
    btnTextColor = '#ffffff',
    fontFamily = 'Inter'
}) => {

    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    return (
        <header
            className="w-full py-4 px-6 shadow-sm sticky top-0 z-50"
            style={{ backgroundColor: bgColor, fontFamily: fontFamily }}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                {/* Logo */}
                <div className="flex-shrink-0">
                    {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="h-10 w-auto object-contain" />
                    ) : (
                        <span className="text-xl font-bold" style={{ color: textColor }}>Logo</span>
                    )}
                </div>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex items-center space-x-8">
                    {links.map((link, index) => (
                        <a
                            key={index}
                            href={link.url}
                            className="text-sm font-medium hover:opacity-80 transition-opacity"
                            style={{ color: textColor }}
                        >
                            {link.label}
                        </a>
                    ))}
                </nav>

                {/* CTA Button & Mobile Menu Trigger (Mobile menu not fully implemented for simplicity in this step) */}
                <div className="flex items-center gap-4">
                    {ctaText && (
                        <a
                            href={ctaLink || '#'}
                            className="hidden md:inline-block px-5 py-2 rounded-lg text-sm font-semibold transition-transform hover:scale-105"
                            style={{ backgroundColor: btnColor, color: btnTextColor }}
                        >
                            {ctaText}
                        </a>
                    )}
                </div>
            </div>
        </header>
    );
};
