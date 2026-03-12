import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { RenderHtml } from '../RenderHtml';

interface StatItem {
    number: string;
    label: string;
    description?: string;
}

interface StatsSessionProps {
    stats: StatItem[];
    bgColor?: string;
    numberColor?: string;
    labelColor?: string;
    numberFont?: string;
    labelFont?: string;
}

export const StatsSession: React.FC<StatsSessionProps> = ({
    stats = [],
    bgColor = '#1f2937',
    numberColor = '#ffffff',
    labelColor = '#9ca3af',
    numberFont = 'Inter',
    labelFont = 'Inter'
}) => {
    useEffect(() => {
        if (numberFont) loadFont(numberFont);
        if (labelFont) loadFont(labelFont);
    }, [numberFont, labelFont]);

    return (
        <section className="py-20 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
                    {stats.map((stat, index) => (
                        <div key={index} className="p-4">
                            <RenderHtml
                                html={stat.number}
                                className="text-4xl md:text-5xl font-bold mb-2 whitespace-nowrap"
                                style={{ color: numberColor, fontFamily: numberFont } as any}
                            />
                            <RenderHtml
                                html={stat.label}
                                className="text-lg font-medium mb-1 whitespace-nowrap"
                                style={{ color: numberColor, fontFamily: labelFont } as any}
                            />
                            {stat.description && (
                                <RenderHtml
                                    html={stat.description}
                                    className="text-sm"
                                    style={{ color: labelColor, fontFamily: labelFont } as any}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
