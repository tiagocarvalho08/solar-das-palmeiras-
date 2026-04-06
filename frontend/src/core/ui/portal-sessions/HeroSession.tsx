import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { RenderHtml } from '../RenderHtml';

interface HeroSessionProps {
    title: string;
    subtitle?: string;
    imageUrl?: string;
    ctaText?: string;
    ctaLink?: string;
    titleColor?: string;
    subtitleColor?: string;
    btnColor?: string;
    btnTextColor?: string;
    bgColor?: string;
    titleFont?: string;
    subtitleFont?: string;
    ctaFont?: string;
    showOverlay?: boolean;
    overlayOpacity?: number;
}

export const HeroSession: React.FC<HeroSessionProps> = ({
    title, subtitle, imageUrl, ctaText, ctaLink,
    titleColor = '#ffffff',
    subtitleColor = '#e5e7eb',
    btnColor = '#2563eb',
    btnTextColor = '#ffffff',
    bgColor = '#111827',
    titleFont = 'Inter',
    subtitleFont = 'Inter',
    ctaFont = 'Inter',
    showOverlay = true,
    overlayOpacity = 60
}) => {

    useEffect(() => {
        if (titleFont) loadFont(titleFont);
        if (subtitleFont) loadFont(subtitleFont);
        if (ctaFont) loadFont(ctaFont);
    }, [titleFont, subtitleFont, ctaFont]);

    return (
        <section
            className="relative h-[600px] flex items-center justify-center overflow-hidden"
            style={{ backgroundColor: bgColor, color: titleColor }}
        >
            {imageUrl && (
                <img
                    src={imageUrl}
                    alt={title}
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ opacity: showOverlay ? (overlayOpacity / 100) : 1 }}
                />
            )}
            <div className="relative z-10 text-center px-4 max-w-4xl space-y-6">
                <RenderHtml
                    html={title}
                    className="text-5xl md:text-6xl font-bold text-center"
                    style={{ color: titleColor, fontFamily: titleFont } as any}
                />
                {subtitle && (
                    <RenderHtml
                        html={subtitle}
                        className="text-xl md:text-2xl text-center"
                        style={{ color: subtitleColor, fontFamily: subtitleFont } as any}
                    />
                )}
                {ctaText && (
                    <div className="pt-4">
                        <a
                            href={ctaLink || '#'}
                            className="inline-block font-semibold py-3 px-8 rounded-lg transition duration-300 hover:opacity-90 transform hover:scale-105"
                            style={{ backgroundColor: btnColor, color: btnTextColor, fontFamily: ctaFont }}
                        >
                            {ctaText}
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
};
