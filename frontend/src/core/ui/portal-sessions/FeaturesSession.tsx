import React, { useEffect } from 'react';
import * as LucideIcons from 'lucide-react';
import { loadFont } from '../FontSelector';
import { RenderHtml } from '../RenderHtml';

interface FeatureItem {
    title: string;
    description: string;
    icon?: string;
    iconColor?: string;
    titleColor?: string;
    descColor?: string;
    titleFont?: string;
    descFont?: string;
}

interface FeaturesSessionProps {
    title: string;
    titleColor?: string;
    cardBgColor?: string;
    items: FeatureItem[];
    titleFont?: string;
}

export const FeaturesSession: React.FC<FeaturesSessionProps> = ({
    title,
    items,
    titleColor = '#111827',
    cardBgColor = '#ffffff',
    titleFont = 'Inter'
}) => {

    useEffect(() => {
        if (titleFont) loadFont(titleFont);
        items.forEach(item => {
            if (item.titleFont) loadFont(item.titleFont);
            if (item.descFont) loadFont(item.descFont);
        });
    }, [titleFont, items]);

    return (
        <section className="py-20 px-4 md:px-8 bg-gray-50/50">
            <div className="max-w-7xl mx-auto">
                <RenderHtml
                    html={title}
                    className="text-3xl md:text-4xl font-bold text-center mb-16"
                    style={{ color: titleColor, fontFamily: titleFont } as any}
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {items.map((item, index) => {
                        const IconComponent = item.icon && (LucideIcons as any)[item.icon]
                            ? (LucideIcons as any)[item.icon]
                            : LucideIcons.Star;

                        return (
                            <div
                                key={index}
                                className="flex flex-col items-center text-center p-8 rounded-2xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100"
                                style={{ backgroundColor: cardBgColor }}
                            >
                                <div
                                    className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-transform hover:scale-110"
                                    style={{
                                        backgroundColor: item.iconColor ? `${item.iconColor}15` : '#eff6ff',
                                        color: item.iconColor || '#2563eb'
                                    }}
                                >
                                    <IconComponent className="w-8 h-8" />
                                </div>
                                <RenderHtml
                                    html={item.title}
                                    className="text-xl font-bold mb-3"
                                    style={{ color: item.titleColor || '#1f2937', fontFamily: item.titleFont || 'Inter' } as any}
                                />
                                <RenderHtml
                                    html={item.description}
                                    className="leading-relaxed"
                                    style={{ color: item.descColor || '#6b7280', fontFamily: item.descFont || 'Inter' }}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
