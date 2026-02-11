import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';

interface SplitContentSessionProps {
    title?: string;
    description?: string;
    imageUrl?: string;
    ctaText?: string;
    ctaLink?: string;
    imagePosition?: 'left' | 'right';
    bgColor?: string;
    textColor?: string;
    btnColor?: string;
    btnTextColor?: string;
    titleFont?: string;
    descFont?: string;
    ctaFont?: string;
}

export const SplitContentSession: React.FC<SplitContentSessionProps> = ({
    title,
    description,
    imageUrl,
    ctaText,
    ctaLink,
    imagePosition = 'right',
    bgColor = '#ffffff',
    textColor = '#1f2937',
    btnColor = '#2563eb',
    btnTextColor = '#ffffff',
    titleFont = 'Inter',
    descFont = 'Inter',
    ctaFont = 'Inter'
}) => {
    useEffect(() => {
        if (titleFont) loadFont(titleFont);
        if (descFont) loadFont(descFont);
        if (ctaFont) loadFont(ctaFont);
    }, [titleFont, descFont, ctaFont]);

    return (
        <section className="py-20 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12 lg:gap-20">
                {/* Content Order Logic */}
                <div className={`flex-1 ${imagePosition === 'left' ? 'md:order-2' : ''}`}>
                    {title && (
                        <h2
                            className="text-3xl md:text-4xl font-bold mb-6"
                            style={{ color: textColor, fontFamily: titleFont }}
                        >
                            {title}
                        </h2>
                    )}
                    {description && (
                        <p
                            className="text-lg leading-relaxed mb-8 opacity-90"
                            style={{ color: textColor, fontFamily: descFont }}
                        >
                            {description}
                        </p>
                    )}
                    {ctaText && (
                        <a
                            href={ctaLink || '#'}
                            className="inline-block px-8 py-3 rounded-lg font-semibold transition-transform hover:scale-105"
                            style={{ backgroundColor: btnColor, color: btnTextColor, fontFamily: ctaFont }}
                        >
                            {ctaText}
                        </a>
                    )}
                </div>

                <div className={`flex-1 ${imagePosition === 'left' ? 'md:order-1' : ''}`}>
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={title || 'Section Image'}
                            className="w-full h-auto rounded-2xl shadow-xl object-cover aspect-[4/3]"
                        />
                    ) : (
                        <div className="w-full aspect-[4/3] bg-gray-200 rounded-2xl flex items-center justify-center text-gray-400">
                            Imagem
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};
