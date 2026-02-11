import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';

interface MenuLink {
    label: string;
    url: string;
    items?: MenuLink[];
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
    companyName?: string;
    companyNameColor?: string;
    companyNameFont?: string;
    companyNameSize?: string;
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
    fontFamily = 'Inter',
    companyName,
    companyNameColor = '#1f2937',
    companyNameFont = 'Inter',
    companyNameSize = 'text-xl'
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
                {/* Logo & Company Name */}
                <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                        {logoUrl ? (
                            <img src={logoUrl} alt="Logo" className="h-10 w-auto object-contain" />
                        ) : (
                            <span className="text-xl font-bold" style={{ color: textColor }}>Logo</span>
                        )}
                    </div>
                    {companyName && (
                        <span
                            className={`font-bold ${companyNameSize}`}
                            style={{
                                color: companyNameColor,
                                fontFamily: companyNameFont
                            }}
                        >
                            {companyName}
                        </span>
                    )}
                </div>

                {/* Desktop Navigation */}
                <nav className="hidden md:flex items-center space-x-8">
                    {links.map((link: any, index: number) => (
                        <div key={index} className="relative group">
                            {link.items && link.items.length > 0 ? (
                                <>
                                    <button
                                        className="flex items-center text-sm font-medium hover:opacity-80 transition-opacity focus:outline-none"
                                        style={{ color: textColor }}
                                    >
                                        {link.label}
                                        <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>

                                    {/* Dropdown Menu */}
                                    <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-left z-50 overflow-hidden border border-gray-100">
                                        <div className="py-2">
                                            {link.items.map((subItem: any, subIndex: number) => (
                                                <a
                                                    key={subIndex}
                                                    href={subItem.url}
                                                    className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors border-b border-gray-50 last:border-0"
                                                >
                                                    {subItem.label}
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <a
                                    href={link.url}
                                    className="text-sm font-medium hover:opacity-80 transition-opacity"
                                    style={{ color: textColor }}
                                >
                                    {link.label}
                                </a>
                            )}
                        </div>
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
