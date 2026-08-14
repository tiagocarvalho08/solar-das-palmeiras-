import React, { useState, useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { ChevronDown, ChevronUp, ArrowRight, Search } from 'lucide-react';
import { RenderHtml } from '../RenderHtml';

interface FaqItem {
    question: string;
    answer: string;
}

interface FaqSessionProps {
    title?: string;
    subtitle?: string;
    items: FaqItem[];
    bgColor?: string;
    textColor?: string;
    titleColor?: string;
    questionColor?: string;
    answerColor?: string;
    fontFamily?: string;
    footerLabel?: string;
    footerUrl?: string;
}

export const FaqSession: React.FC<FaqSessionProps> = ({
    title,
    subtitle,
    items = [],
    bgColor = '#ffffff',
    textColor = '#4b5563',
    titleColor = '#111827',
    questionColor = '#1f2937',
    answerColor = '#4b5563',
    fontFamily = 'Inter',
    footerLabel,
    footerUrl
}) => {
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    const toggleIndex = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    const filteredItems = items.filter(item => 
        item.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
        item.answer.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <section className="py-16 px-6" style={{ backgroundColor: bgColor, fontFamily: fontFamily }}>
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-12">
                    {title && (
                        <RenderHtml
                            html={title}
                            className="text-3xl font-bold mb-4 text-center"
                            style={{ color: titleColor }}
                        />
                    )}
                    {subtitle && (
                        <RenderHtml
                            html={subtitle}
                            className="text-lg text-center"
                            style={{ color: textColor }}
                        />
                    )}
                </div>

                {/* Barra de Busca Premium */}
                <div className="max-w-xl mx-auto mb-12 relative group">
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-blue-500 transition-colors">
                        <Search className="w-5 h-5" />
                    </div>
                    <input 
                        type="text" 
                        placeholder="Busque por termos..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all font-medium text-gray-700"
                    />
                </div>

                <div className="space-y-4">
                    {filteredItems.map((item, index) => (
                        <div
                            key={index}
                            className="border rounded-lg overflow-hidden bg-white shadow-sm transition-all duration-200"
                        >
                            <button
                                className="w-full px-6 py-4 text-left flex justify-between items-center focus:outline-none hover:bg-gray-50 transition-colors"
                                onClick={() => toggleIndex(index)}
                            >
                                <RenderHtml
                                    html={item.question}
                                    className="font-semibold text-lg"
                                    style={{ color: questionColor }}
                                />
                                {openIndex === index ? (
                                    <ChevronUp className="w-5 h-5 text-gray-400" />
                                ) : (
                                    <ChevronDown className="w-5 h-5 text-gray-400" />
                                )}
                            </button>
                            <div
                                className={`px-6 overflow-hidden transition-all duration-500 ease-in-out ${openIndex === index ? 'max-h-[2000px] py-4 opacity-100' : 'max-h-0 py-0 opacity-0'
                                    }`}
                            >
                                <RenderHtml
                                    html={item.answer}
                                    style={{ color: answerColor }}
                                />
                            </div>
                        </div>
                    ))}
                    {filteredItems.length === 0 && (
                        <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                            Nenhum resultado encontrado para "{searchTerm}"
                        </div>
                    )}
                </div>

                {(footerLabel || footerUrl) && (
                    <div className="mt-12 pt-8 border-t border-gray-100 text-center">
                        <a 
                            href={footerUrl || '#'} 
                            className="inline-flex items-center gap-2 font-bold transition-all hover:translate-x-1 group"
                            style={{ color: titleColor }}
                        >
                            {footerLabel || 'Ainda tem dúvidas?'}
                            <ArrowRight className="w-4 h-4 opacity-70 group-hover:opacity-100 transition-opacity" />
                        </a>
                    </div>
                )}
            </div>
        </section>
    );
};
