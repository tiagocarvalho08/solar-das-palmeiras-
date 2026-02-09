import React from 'react';
import * as LucideIcons from 'lucide-react';

interface CardItem {
    title: string;
    description: string;
    icon?: string;
    iconColor?: string;
    titleColor?: string;
    descColor?: string;
}

interface CardGridSessionProps {
    title?: string;
    titleColor?: string;
    cardBgColor?: string;
    items: CardItem[];
}

export const CardGridSession: React.FC<CardGridSessionProps> = ({
    title,
    titleColor = '#111827',
    cardBgColor = '#ffffff',
    items = []
}) => {
    return (
        <section className="py-16 px-4 md:px-8 bg-gray-50">
            <div className="max-w-7xl mx-auto">
                {title && (
                    <h2
                        className="text-3xl font-bold text-center mb-12"
                        style={{ color: titleColor }}
                    >
                        {title}
                    </h2>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {items.map((item, index) => {
                        // Resolução dinâmica do ícone
                        const IconComponent = item.icon && (LucideIcons as any)[item.icon]
                            ? (LucideIcons as any)[item.icon]
                            : LucideIcons.HelpCircle;

                        return (
                            <div
                                key={index}
                                className="p-8 rounded-2xl shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-start gap-4"
                                style={{ backgroundColor: cardBgColor }}
                            >
                                <div
                                    className="p-3 rounded-lg bg-opacity-10 mb-2"
                                    style={{
                                        backgroundColor: item.iconColor ? `${item.iconColor}20` : '#e0e7ff',
                                        color: item.iconColor || '#4f46e5'
                                    }}
                                >
                                    <IconComponent className="w-8 h-8" />
                                </div>

                                <h3
                                    className="text-xl font-bold"
                                    style={{ color: item.titleColor || '#1f2937' }}
                                >
                                    {item.title}
                                </h3>

                                <p
                                    className="text-base leading-relaxed"
                                    style={{ color: item.descColor || '#6b7280' }}
                                >
                                    {item.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
