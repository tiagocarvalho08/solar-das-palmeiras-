import React from 'react';

interface TestimonialItem {
    name: string;
    role: string;
    text: string;
    avatar?: string;
    nameColor?: string;
    roleColor?: string;
    textColor?: string;
}

interface TestimonialsSessionProps {
    title?: string;
    titleColor?: string;
    cardBgColor?: string;
    items: TestimonialItem[];
}

export const TestimonialsSession: React.FC<TestimonialsSessionProps> = ({
    title,
    titleColor = '#111827',
    cardBgColor = '#ffffff',
    items = []
}) => {
    return (
        <section className="py-20 px-4 md:px-8 bg-gray-50/50">
            <div className="max-w-7xl mx-auto">
                {title && (
                    <h2
                        className="text-3xl font-bold text-center mb-16"
                        style={{ color: titleColor }}
                    >
                        {title}
                    </h2>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {items.map((item, index) => (
                        <div
                            key={index}
                            className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-full"
                            style={{ backgroundColor: cardBgColor }}
                        >
                            <div className="mb-6 relative">
                                <svg className="absolute -top-4 -left-4 w-8 h-8 text-blue-100" fill="currentColor" viewBox="0 0 32 32" aria-hidden="true">
                                    <path d="M9.352 4C4.456 7.456 1 13.12 1 19.36c0 5.088 3.072 8.064 6.624 8.064 3.36 0 5.856-2.688 5.856-5.856 0-3.168-2.208-5.472-5.088-5.472-.576 0-1.344.096-1.536.192.48-3.264 3.552-7.104 6.624-9.024L9.352 4zm16.512 0c-4.8 3.456-8.256 9.12-8.256 15.36 0 5.088 3.072 8.064 6.624 8.064 3.264 0 5.856-2.688 5.856-5.856 0-3.168-2.304-5.472-5.184-5.472-.576 0-1.248.096-1.44.192.48-3.264 3.456-7.104 6.528-9.024L25.864 4z" />
                                </svg>
                                <p
                                    className="relative z-10 text-lg italic leading-relaxed pt-2"
                                    style={{ color: item.textColor || '#4b5563' }}
                                >
                                    "{item.text}"
                                </p>
                            </div>

                            <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-50">
                                {item.avatar && (
                                    <img
                                        src={item.avatar}
                                        alt={item.name}
                                        className="w-12 h-12 rounded-full object-cover bg-gray-200"
                                    />
                                )}
                                <div>
                                    <h4
                                        className="font-bold text-sm"
                                        style={{ color: item.nameColor || '#1f2937' }}
                                    >
                                        {item.name}
                                    </h4>
                                    <p
                                        className="text-xs"
                                        style={{ color: item.roleColor || '#9ca3af' }}
                                    >
                                        {item.role}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
