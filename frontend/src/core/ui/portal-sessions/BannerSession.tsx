import React from 'react';
import { Button, RenderHtml } from '../../ui';

interface BannerSessionProps {
    title?: string;
    description?: string;
    ctaText?: string;
    ctaLink?: string;
    bgImage?: string;
    bgColor?: string;
    titleColor?: string;
    descColor?: string;
    btnColor?: string;
    btnTextColor?: string;
}

export const BannerSession: React.FC<BannerSessionProps> = ({
    title,
    description,
    ctaText,
    ctaLink,
    bgImage,
    bgColor = '#1f2937', // Default dark gray
    titleColor = '#ffffff',
    descColor = '#d1d5db',
    btnColor = '#3b82f6', // Default blue-500
    btnTextColor = '#ffffff'
}) => {
    const bgStyle: React.CSSProperties = {
        backgroundColor: bgColor,
        backgroundImage: bgImage ? `url(${bgImage})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
    };

    return (
        <section style={bgStyle} className="relative py-20 px-4 md:px-8 flex flex-col items-center justify-center text-center min-h-[400px]">
            {/* Overlay para legibilidade se tiver imagem */}
            {bgImage && <div className="absolute inset-0 bg-black/50 z-0"></div>}

            <div className="relative z-10 max-w-3xl mx-auto space-y-6">
                {title && (
                    <RenderHtml
                        html={title}
                        className="text-4xl md:text-5xl font-bold tracking-tight text-center"
                        style={{ color: titleColor }}
                    />
                )}

                {description && (
                    <RenderHtml
                        html={description}
                        className="text-lg md:text-xl leading-relaxed text-center"
                        style={{ color: descColor }}
                    />
                )}

                {ctaText && (
                    <div className="pt-4">
                        <Button
                            onClick={() => ctaLink && window.open(ctaLink, '_blank')}
                            className="font-semibold px-8 py-3 text-lg h-auto transition-transform hover:scale-105"
                            style={{
                                backgroundColor: btnColor,
                                color: btnTextColor,
                                borderColor: btnColor
                            }}
                        >
                            {ctaText}
                        </Button>
                    </div>
                )}
            </div>
        </section>
    );
};
