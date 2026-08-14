import React, { useState, useEffect } from 'react';
import { loadFont } from '../FontSelector';
import { Cookie, X } from 'lucide-react';

interface CookieConsentSessionProps {
    title?: string;
    text?: string;
    acceptText?: string;
    rejectText?: string;
    policyText?: string;
    policyLink?: string;
    bgColor?: string;
    textColor?: string;
    btnColor?: string;
    btnTextColor?: string;
    fontFamily?: string;
}

export const CookieConsentSession: React.FC<CookieConsentSessionProps> = ({
    title = 'Controle sua privacidade',
    text = 'Nosso site usa cookies para melhorar a navegação.',
    acceptText = 'Aceitar',
    rejectText = 'Rejeitar',
    policyText = 'Política de Privacidade',
    policyLink = '#',
    bgColor = '#ffffff',
    textColor = '#1f2937',
    btnColor = '#2563eb',
    btnTextColor = '#ffffff',
    fontFamily = 'Inter'
}) => {
    const [isVisible, setIsVisible] = useState(true);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    useEffect(() => {
        if (fontFamily) loadFont(fontFamily);
    }, [fontFamily]);

    if (!isVisible) return null;

    return (
        <>
            {/* Banner Fixed Bottom */}
            {!isSettingsOpen && (
                <div
                    className="fixed bottom-6 left-6 max-w-sm w-full rounded-2xl shadow-2xl p-6 z-50 border border-gray-100 animate-fade-in-up"
                    style={{ fontFamily: fontFamily, backgroundColor: bgColor, color: textColor }}
                >
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                <Cookie className="w-5 h-5" />
                            </div>
                            <h3 className="font-bold text-gray-900">{title}</h3>
                        </div>
                        <button onClick={() => setIsVisible(false)} className="text-gray-400 hover:text-gray-600">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                        {text} <a href={policyLink} className="underline hover:text-blue-600">{policyText}</a>.
                    </p>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Minhas opções
                        </button>
                        <button
                            onClick={() => setIsVisible(false)}
                            className="flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-colors hover:opacity-90"
                            style={{ backgroundColor: btnColor, color: btnTextColor }}
                        >
                            {acceptText}
                        </button>
                    </div>
                </div>
            )}

            {/* Config Modal */}
            {isSettingsOpen && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ fontFamily: fontFamily }}>
                    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-up">
                        <div className="p-6 border-b flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                    <Cookie className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-gray-900">Preferências de Cookies</h3>
                                    <p className="text-sm text-gray-500">Gerencie suas configurações de privacidade</p>
                                </div>
                            </div>
                            <button onClick={() => setIsSettingsOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            <div className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <h4 className="font-bold text-gray-900">Necessários (2/2)</h4>
                                        <div className="w-10 h-5 bg-blue-600 rounded-full relative cursor-not-allowed opacity-50">
                                            <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full"></div>
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500">Essenciais para o funcionamento do site. Não podem ser desativados.</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 p-4 hover:bg-blue-50/50 rounded-xl transition-colors border border-transparent hover:border-blue-100">
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <h4 className="font-bold text-gray-900">Marketing</h4>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" className="sr-only peer" defaultChecked />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                        </label>
                                    </div>
                                    <p className="text-xs text-gray-500">Usados para entregar publicidade relevante e medir a eficácia das campanhas.</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-4 p-4 hover:bg-blue-50/50 rounded-xl transition-colors border border-transparent hover:border-blue-100">
                                <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                        <h4 className="font-bold text-gray-900">Performance</h4>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" className="sr-only peer" defaultChecked />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                        </label>
                                    </div>
                                    <p className="text-xs text-gray-500">Ajudam a entender como os visitantes interagem com o site, coletando métricas anônimas.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 border-t bg-gray-50 rounded-b-2xl flex justify-between items-center">
                            <button
                                onClick={() => setIsVisible(false)}
                                className="px-6 py-2.5 text-sm font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                            >
                                {rejectText}
                            </button>
                            <button
                                onClick={() => { setIsSettingsOpen(false); setIsVisible(false); }}
                                className="px-8 py-2.5 text-sm font-bold shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 rounded-xl transition-all transform hover:-translate-y-0.5"
                                style={{ backgroundColor: btnColor, color: btnTextColor }}
                            >
                                Salvar preferências
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
