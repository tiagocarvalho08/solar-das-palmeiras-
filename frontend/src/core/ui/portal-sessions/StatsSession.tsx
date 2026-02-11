import React, { useEffect } from 'react';
import { loadFont } from '../FontSelector';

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
                            <div
                                className="text-4xl md:text-5xl font-bold mb-2"
                                style={{ color: numberColor, fontFamily: numberFont }}
                            >
                                {stat.number}
                            </div>
                            <div
                                className="text-lg font-medium mb-1"
                                style={{ color: numberColor, fontFamily: labelFont }}
                            >
                                {stat.label}
                            </div>
                            {stat.description && (
                                <p
                                    className="text-sm"
                                    style={{ color: labelColor, fontFamily: labelFont }}
                                >
                                    {stat.description}
                                </p>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
