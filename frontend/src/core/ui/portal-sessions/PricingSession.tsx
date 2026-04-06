import React, { useState, useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { Check } from 'lucide-react';

interface PricingPlan {
    name: string;
    priceMonthly: string;
    priceAnnual: string;
    description?: string;
    features: string[];
    ctaText: string;
    ctaLink: string;
    isPopular?: boolean;
    buttonColor?: string;
}

interface PricingSessionProps {
    title?: string;
    subtitle?: string;
    plans: PricingPlan[];
    bgColor?: string;
    textColor?: string;
    titleColor?: string;
    cardBgColor?: string;
    fontFamily?: string;
}

export const PricingSession: React.FC<PricingSessionProps> = ({
    title,
    subtitle,
    plans = [],
    bgColor = '#f9fafb',
    textColor = '#4b5563',
    titleColor = '#111827',
    cardBgColor = '#ffffff',
    fontFamily = 'Inter'
}) => {
    const [isAnnual, setIsAnnual] = useState(false);
    const hasAnnualPrices = plans.some(plan => plan.priceAnnual && plan.priceAnnual.trim() !== '' && plan.priceAnnual !== 'Sob Consulta');

    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    return (
        <section className="py-20 px-6" style={{ backgroundColor: bgColor, fontFamily: fontFamily }}>
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    {title && (
                        <h2 className="text-3xl md:text-4xl font-bold mb-4" style={{ color: titleColor }}>
                            {title}
                        </h2>
                    )}
                    {subtitle && (
                        <p className="text-xl max-w-2xl mx-auto mb-8" style={{ color: textColor }}>
                            {subtitle}
                        </p>
                    )}

                    {/* Toggle */}
                    {hasAnnualPrices && (
                        <div className="flex items-center justify-center gap-4">
                            <span className={`text-sm font-semibold ${!isAnnual ? 'text-blue-600' : 'text-gray-500'}`}>Mensal</span>
                            <button
                                className={`w-14 h-7 flex items-center bg-gray-300 rounded-full p-1 duration-300 ease-in-out ${isAnnual ? 'bg-blue-600' : 'bg-gray-300'}`}
                                onClick={() => setIsAnnual(!isAnnual)}
                            >
                                <div className={`bg-white w-5 h-5 rounded-full shadow-md transform duration-300 ease-in-out ${isAnnual ? 'translate-x-7' : ''}`}></div>
                            </button>
                            <span className={`text-sm font-semibold ${isAnnual ? 'text-blue-600' : 'text-gray-500'}`}>Anual <span className="text-xs text-green-500 ml-1 font-normal">(Economize 20%)</span></span>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {plans.map((plan, index) => (
                        <div
                            key={index}
                            className={`relative rounded-2xl shadow-lg p-8 flex flex-col ${plan.isPopular ? 'border-2 border-blue-500 transform scale-105 z-10' : 'border border-gray-100'}`}
                            style={{ backgroundColor: cardBgColor }}
                        >
                            {plan.isPopular && (
                                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wide">
                                    Mais Popular
                                </div>
                            )}

                            <h3 className="text-xl font-bold mb-2" style={{ color: titleColor }}>{plan.name}</h3>
                            {plan.description && <p className="text-sm text-gray-500 mb-6">{plan.description}</p>}

                            <div className="mb-6">
                                <span className="text-4xl font-bold" style={{ color: titleColor }}>
                                    {isAnnual ? plan.priceAnnual : plan.priceMonthly}
                                </span>
                                <span className="text-gray-500">/{isAnnual ? 'ano' : 'mês'}</span>
                            </div>

                            <a
                                href={plan.ctaLink}
                                className={`w-full py-3 rounded-lg font-semibold text-center transition-colors mb-8 ${plan.isPopular ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-100 text-gray-900 hover:bg-gray-200'}`}
                                style={plan.buttonColor ? { backgroundColor: plan.buttonColor, color: '#fff' } : {}}
                            >
                                {plan.ctaText}
                            </a>

                            <div className="flex-1">
                                <ul className="space-y-4">
                                    {plan.features.map((feature, idx) => (
                                        <li key={idx} className="flex items-start gap-3">
                                            <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-100 flex items-center justify-center mt-0.5">
                                                <Check className="w-3 h-3 text-green-600" />
                                            </div>
                                            <span className="text-sm text-gray-600">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
