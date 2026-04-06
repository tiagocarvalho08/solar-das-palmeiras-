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
        <section className="py-12 md:py-20 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-wrap justify-center gap-8 md:gap-12 text-center">
                    {stats.map((stat, index) => (
                        <div key={index} className="p-4 flex flex-col items-center min-w-[200px] flex-1 max-w-[300px]">
                            <RenderHtml
                                html={stat.number}
                                className="text-4xl md:text-5xl font-bold mb-2 break-words text-center"
                                style={{ color: numberColor, fontFamily: numberFont } as any}
                            />
                            <RenderHtml
                                html={stat.label}
                                className="text-lg font-medium mb-1 break-words text-center"
                                style={{ color: numberColor, fontFamily: labelFont } as any}
                            />
                            {stat.description && (
                                <RenderHtml
                                    html={stat.description}
                                    className="text-sm opacity-90 text-center"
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
