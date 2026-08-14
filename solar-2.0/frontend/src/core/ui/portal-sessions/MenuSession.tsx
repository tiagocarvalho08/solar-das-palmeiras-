import React, { useEffect, useState } from 'react';
import { loadFont } from '../FontSelector';
import { RenderHtml } from '../RenderHtml';
import { Menu, X, ChevronDown, ChevronUp } from 'lucide-react';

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
    const [logoError, setLogoError] = React.useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [openSubmenus, setOpenSubmenus] = useState<number[]>([]);

    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    const toggleSubmenu = (index: number) => {
        setOpenSubmenus(prev => 
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    return (
        <header
            className="w-full py-4 px-6 shadow-sm relative z-[1001]"
            style={{ backgroundColor: bgColor, fontFamily: fontFamily }}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                {/* Logo & Company Name */}
                <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                        {logoUrl && !logoError ? (
                            <img
                                src={logoUrl}
                                alt="Logo"
                                className="h-10 w-auto object-contain"
                                onError={() => setLogoError(true)}
                            />
                        ) : null}
                    </div>
                    {companyName && (
                        <RenderHtml
                            html={companyName}
                            className={`font-bold ${companyNameSize}`}
                            style={{
                                color: companyNameColor,
                                fontFamily: companyNameFont
                            }}
                        />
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
                                        style={{ color: textColor, fontFamily: fontFamily }}
                                    >
                                        <RenderHtml html={link.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                        <ChevronDown className="w-4 h-4 ml-1" />
                                    </button>

                                    {/* Dropdown Menu */}
                                    <div className="absolute left-0 mt-2 w-56 bg-white rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-left z-50 overflow-hidden border border-gray-100">
                                        <div className="py-2">
                                            {link.items.map((subItem: any, subIndex: number) => (
                                                <a
                                                    key={subIndex}
                                                    href={subItem.url}
                                                    className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600 transition-colors border-b border-gray-50 last:border-0"
                                                    style={{ color: textColor, fontFamily: fontFamily }}
                                                >
                                                    <RenderHtml html={subItem.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <a
                                    href={link.url}
                                    className="text-sm font-medium hover:opacity-80 transition-opacity"
                                    style={{ color: textColor, fontFamily: fontFamily }}
                                >
                                    <RenderHtml html={link.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                </a>
                            )}
                        </div>
                    ))}
                </nav>

                {/* Desktop CTA & Mobile Toggle */}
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

                    {/* Mobile Menu Toggle */}
                    <button
                        className="md:hidden p-2 rounded-lg transition-colors hover:bg-black/5"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        style={{ color: textColor }}
                    >
                        {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>
            </div>

            {/* Mobile Navigation Drawer */}
            <div 
                className={`md:hidden fixed inset-0 z-[1000] transition-opacity duration-300 ${isMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
                onClick={() => setIsMenuOpen(false)}
            >
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
                <div 
                    className={`absolute right-0 top-0 h-full w-4/5 max-w-sm shadow-2xl transition-transform duration-300 transform ${isMenuOpen ? 'translate-x-0' : 'translate-x-full'}`}
                    style={{ backgroundColor: bgColor }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex flex-col h-full">
                        {/* Mobile Header */}
                        <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: `${textColor}10` }}>
                            <div className="flex items-center gap-2">
                                {logoUrl && !logoError && (
                                    <img src={logoUrl} alt="Logo" className="h-8 w-auto object-contain" />
                                )}
                                {companyName && (
                                    <RenderHtml
                                        html={companyName}
                                        className="font-bold text-lg"
                                        style={{ color: companyNameColor, fontFamily: companyNameFont }}
                                    />
                                )}
                            </div>
                            <button 
                                onClick={() => setIsMenuOpen(false)}
                                style={{ color: textColor }}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Mobile Links */}
                        <div className="flex-1 overflow-y-auto p-4">
                            <nav className="flex flex-col space-y-2">
                                {links.map((link, index) => (
                                    <div key={index} className="flex flex-col">
                                        {link.items && link.items.length > 0 ? (
                                            <>
                                                <button
                                                    onClick={() => toggleSubmenu(index)}
                                                    className="flex items-center justify-between p-3 rounded-lg text-base font-medium transition-colors hover:bg-black/5"
                                                    style={{ color: textColor, fontFamily: fontFamily }}
                                                >
                                                    <RenderHtml html={link.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                                    {openSubmenus.includes(index) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                                </button>
                                                <div className={`pl-4 overflow-hidden transition-all ${openSubmenus.includes(index) ? 'mt-1 mb-2' : 'h-0'}`}>
                                                    {link.items.map((subItem, subIndex) => (
                                                        <a
                                                            key={subIndex}
                                                            href={subItem.url}
                                                            className="block p-3 rounded-lg text-sm opacity-80 hover:opacity-100 hover:bg-black/5"
                                                            style={{ color: textColor, fontFamily: fontFamily }}
                                                            onClick={() => setIsMenuOpen(false)}
                                                        >
                                                            <RenderHtml html={subItem.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                                        </a>
                                                    ))}
                                                </div>
                                            </>
                                        ) : (
                                            <a
                                                href={link.url}
                                                className="p-3 rounded-lg text-base font-medium transition-colors hover:bg-black/5"
                                                style={{ color: textColor, fontFamily: fontFamily }}
                                                onClick={() => setIsMenuOpen(false)}
                                            >
                                                <RenderHtml html={link.label} style={{ color: textColor, fontFamily: fontFamily }} />
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </nav>
                        </div>

                        {/* Mobile Footer (CTA) */}
                        {ctaText && (
                            <div className="p-6 border-t" style={{ borderColor: `${textColor}10` }}>
                                <a
                                    href={ctaLink || '#'}
                                    className="block w-full text-center py-3 rounded-xl font-bold transition-transform active:scale-95"
                                    style={{ backgroundColor: btnColor, color: btnTextColor }}
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    {ctaText}
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

