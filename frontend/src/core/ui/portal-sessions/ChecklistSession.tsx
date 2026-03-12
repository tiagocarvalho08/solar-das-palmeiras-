import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { CheckCircle } from 'lucide-react';
import { RenderHtml } from '../RenderHtml';

interface ChecklistSessionProps {
    title?: string;
    titleColor?: string;
    titleFont?: string;
    bgColor?: string;
    items?: string[];
    iconColor?: string;
    textColor?: string;
    textFont?: string;
}

export const ChecklistSession: React.FC<ChecklistSessionProps> = ({
    title,
    titleColor = '#111827',
    titleFont = 'Inter',
    bgColor = '#ffffff',
    items = [],
    iconColor = '#10b981',
    textColor = '#374151',
    textFont = 'Inter'
}) => {
    useEffect(() => {
        if (titleFont) loadFont(titleFont);
        if (textFont) loadFont(textFont);
    }, [titleFont, textFont]);

    return (
        <section className="py-16 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
            <div className="max-w-4xl mx-auto">
                {title && (
                    <RenderHtml
                        html={title}
                        className="text-3xl font-bold text-center mb-12"
                        style={{ color: titleColor, fontFamily: titleFont } as any}
                    />
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    {items.map((item, index) => (
                        <div key={index} className="flex items-start gap-3">
                            <CheckCircle
                                className="w-6 h-6 flex-shrink-0 mt-0.5"
                                style={{ color: iconColor }}
                            />
                            <RenderHtml
                                html={item}
                                className="text-lg leading-relaxed"
                                style={{ color: textColor, fontFamily: textFont } as any}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
