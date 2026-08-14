import React, { useState } from 'react';
import { Home, FileText, Wifi, Check, Upload, ExternalLink } from 'lucide-react';

export const RegrasCasasPage: React.FC = () => {
    const [propertyName, setPropertyName] = useState('Solar das Palmeiras');
    const [address, setAddress] = useState('Rua das Palmeiras, 1500 — Caraguatatuba, SP');
    const [wifiNetwork, setWifiNetwork] = useState('Solar das Palmeiras');
    const [wifiPassword, setWifiPassword] = useState('SolarPalmeiras2026');
    const [checkInTime, setCheckInTime] = useState('14:00');
    const [checkOutTime, setCheckOutTime] = useState('12:00');
    const [quietHours, setQuietHours] = useState('22:00 as 08:00');
    const [petPolicy, setPetPolicy] = useState('Permitido animais de pequeno porte');
    const [sendContractPdf, setSendContractPdf] = useState(true);
    const [sendBoasVindasPdf, setSendBoasVindasPdf] = useState(true);
    const [boasVindasDaysBefore, setBoasVindasDaysBefore] = useState<number>(3);
    const [contractPdfUrl] = useState('https://solardaspalmeiras.com.br/contratos/Modelo_Contrato_Solar_das_Palmeiras.pdf');
    const [boasVindasPdfUrl, setBoasVindasPdfUrl] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('solar_boas_vindas_pdf_url') || 'https://drive.google.com/file/d/1oaG9xvYEZwlzYTX5EySWqeGQ1jgg98NC/view?usp=sharing';
        }
        return 'https://drive.google.com/file/d/1oaG9xvYEZwlzYTX5EySWqeGQ1jgg98NC/view?usp=sharing';
    });

    const handleSaveBoasVindasPdfUrl = (url: string) => {
        setBoasVindasPdfUrl(url);
        if (typeof window !== 'undefined') {
            localStorage.setItem('solar_boas_vindas_pdf_url', url);
        }
    };

    const [contractMessageTemplate, setContractMessageTemplate] = useState<string>(
        `📄 [CONTRATO DE LOCAÇÃO]\n\nOlá! Confirmação da sua reserva no Solar das Palmeiras.\n\nAnexamos o seu PDF do Contrato de Locação por Temporada.\nPor favor, responda "CONCORDO" para confirmar aceite do contrato.`
    );

    const [boasVindasMessageTemplate, setBoasVindasMessageTemplate] = useState<string>(
        `Olá! Faltam 3 dias para o seu check-in. Segue PDF de Boas-Vindas:\n/docs/Solar_das_Palmeiras_Guia_de_boas_vindas.pdf`
    );

    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const triggerToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const handleSaveRules = (e: React.FormEvent) => {
        e.preventDefault();
        triggerToast('Regras da casa e detalhes salvos com sucesso!');
    };

    return (
        <div className="space-y-[21px]">
            {toastMessage && (
                <div className="fixed bottom-[34px] right-[34px] z-50 bg-zinc-900 text-white px-[21px] py-[13px] rounded-[13px] shadow-2xl flex items-center space-x-[13px] text-[13px] font-medium border border-zinc-800 animate-in fade-in">
                    <span className="w-[8px] h-[8px] rounded-full bg-emerald-400"></span>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* Header */}
            <div>
                <h2 className="text-[21px] font-bold text-zinc-900 tracking-tight">Regras da Casa & Propriedade</h2>
                <p className="text-[13px] text-zinc-400 mt-[3px]">Configurações da propriedade, modelo de contrato e envio automático via WhatsApp</p>
            </div>

            <form onSubmit={handleSaveRules} className="space-y-[21px]">
                {/* Propriety Details (Fibonacci Padding 34px) */}
                <div className="bg-white p-[34px] rounded-[21px] border border-zinc-200/60 shadow-2xs space-y-[21px]">
                    <div className="flex items-center space-x-[13px] border-b border-zinc-100 pb-[13px]">
                        <Home className="w-[21px] h-[21px] text-zinc-900" />
                        <h3 className="text-[13px] font-bold text-zinc-900 uppercase tracking-widest">Informações Gerais da Propriedade</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[21px]">
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Nome da Casa / Imóvel</label>
                            <input 
                                type="text" 
                                value={propertyName} 
                                onChange={e => setPropertyName(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] font-bold text-zinc-900 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Endereço Completo</label>
                            <input 
                                type="text" 
                                value={address} 
                                onChange={e => setAddress(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] text-zinc-900 outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Wi-Fi & Horários */}
                <div className="bg-white p-[34px] rounded-[21px] border border-zinc-200/60 shadow-2xs space-y-[21px]">
                    <div className="flex items-center space-x-[13px] border-b border-zinc-100 pb-[13px]">
                        <Wifi className="w-[21px] h-[21px] text-zinc-900" />
                        <h3 className="text-[13px] font-bold text-zinc-900 uppercase tracking-widest">Wi-Fi & Horários Padrão</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[21px]">
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Rede Wi-Fi (SSID)</label>
                            <input 
                                type="text" 
                                value={wifiNetwork} 
                                onChange={e => setWifiNetwork(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] font-bold text-zinc-900 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Senha do Wi-Fi</label>
                            <input 
                                type="text" 
                                value={wifiPassword} 
                                onChange={e => setWifiPassword(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] font-bold text-zinc-900 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Horário Check-In</label>
                            <input 
                                type="text" 
                                value={checkInTime} 
                                onChange={e => setCheckInTime(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] text-zinc-900 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[13px] font-medium">Horário Check-Out</label>
                            <input 
                                type="text" 
                                value={checkOutTime} 
                                onChange={e => setCheckOutTime(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[13px] text-zinc-900 outline-none"
                            />
                        </div>
                    </div>
                </div>

                {/* Contract & Welcome PDF Communications */}
                <div className="bg-white p-[34px] rounded-[21px] border border-zinc-200/60 shadow-2xs space-y-[21px]">
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-[13px]">
                        <div className="flex items-center space-x-[13px]">
                            <FileText className="w-[21px] h-[21px] text-zinc-900" />
                            <div>
                                <h3 className="text-[13px] font-bold text-zinc-900 uppercase tracking-widest">Documentos PDF & Envio de Mensagens Automáticas</h3>
                                <p className="text-[11px] text-zinc-400 font-medium">Configuração dos arquivos PDF e regras de disparo pré-check-in para o hóspede</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-[21px]">
                        {/* MENSAGEM 1: PDF DO CONTRATO */}
                        <div className="p-[21px] bg-slate-50/80 rounded-[13px] border border-zinc-200/80 space-y-[13px]">
                            <div className="flex justify-between items-center">
                                <span className="font-bold text-[13px] text-zinc-900 flex items-center space-x-1.5">
                                    <span>📄 Mensagem 1: PDF do Contrato</span>
                                </span>
                                <span className="px-[8px] py-[3px] rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase">Ato da Reserva</span>
                            </div>
                            
                            <label className="flex items-start space-x-2 cursor-pointer pt-1">
                                <input 
                                    type="checkbox" 
                                    checked={sendContractPdf} 
                                    onChange={e => setSendContractPdf(e.target.checked)} 
                                    className="mt-0.5 w-4 h-4 rounded text-emerald-800 focus:ring-emerald-800"
                                />
                                <span className="text-[12px] text-zinc-700 font-semibold leading-tight">
                                    Marcar e enviar PDF do Contrato em mensagem separada assim que a reserva for confirmada
                                </span>
                            </label>

                            <div className="pt-1">
                                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                                    ✏️ Mensagem de Texto (Editável)
                                </label>
                                <textarea
                                    rows={4}
                                    value={contractMessageTemplate}
                                    onChange={e => setContractMessageTemplate(e.target.value)}
                                    className="w-full bg-white border border-zinc-200 rounded-xl p-2.5 text-[12px] font-medium text-zinc-900 leading-relaxed outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all resize-y"
                                    placeholder="Escreva a mensagem do contrato..."
                                />
                            </div>

                            <div className="flex flex-wrap gap-[8px] pt-[5px]">
                                <a 
                                    href={contractPdfUrl} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="h-[34px] px-[13px] bg-white border border-zinc-200 text-zinc-800 rounded-[8px] text-[12px] font-bold flex items-center space-x-[5px] hover:bg-zinc-100 transition-all shadow-2xs"
                                >
                                    <ExternalLink className="w-[13px] h-[13px]" />
                                    <span>Visualizar Contrato PDF</span>
                                </a>
                                <button type="button" onClick={() => triggerToast('Upload de novo PDF do Contrato concluído!')} className="h-[34px] px-[13px] bg-zinc-900 text-white rounded-[8px] text-[12px] font-bold flex items-center space-x-[5px] hover:bg-zinc-800 transition-all shadow-2xs">
                                    <Upload className="w-[13px] h-[13px]" />
                                    <span>Alterar PDF</span>
                                </button>
                            </div>
                        </div>

                        {/* MENSAGEM 2: PDF DE BOAS-VINDAS (3 DIAS ANTES DO CHECKIN) */}
                        <div className="p-[21px] bg-slate-50/80 rounded-[13px] border border-zinc-200/80 space-y-[13px]">
                            <div className="flex justify-between items-center">
                                <span className="font-bold text-[13px] text-zinc-900 flex items-center space-x-1.5">
                                    <span>🌴 Mensagem 2: PDF de Boas-Vindas</span>
                                </span>
                                <span className="px-[8px] py-[3px] rounded-full bg-slate-200 text-slate-800 text-[9px] font-extrabold uppercase tracking-tight">
                                    ⏰ 3 Dias Antes do Check-in
                                </span>
                            </div>

                            <label className="flex items-start space-x-2 cursor-pointer pt-1">
                                <input 
                                    type="checkbox" 
                                    checked={sendBoasVindasPdf} 
                                    onChange={e => setSendBoasVindasPdf(e.target.checked)} 
                                    className="mt-0.5 w-4 h-4 rounded text-zinc-900 focus:ring-zinc-900"
                                />
                                <span className="text-[12px] text-zinc-800 font-bold leading-tight">
                                    Marcar e enviar PDF de Boas-Vindas (Manual da Casa) em mensagem separada
                                </span>
                            </label>

                            <div className="flex items-center space-x-2 bg-white p-2 rounded-lg border border-zinc-200 text-[11px] font-semibold text-zinc-700">
                                <span>📅 Programação Automática:</span>
                                <select 
                                    value={boasVindasDaysBefore} 
                                    onChange={e => setBoasVindasDaysBefore(Number(e.target.value))}
                                    className="bg-zinc-50 border border-zinc-200 rounded px-2 py-0.5 font-extrabold text-zinc-900 outline-none"
                                >
                                    <option value={3}>Enviar 3 dias antes do Check-in</option>
                                    <option value={5}>Enviar 5 dias antes do Check-in</option>
                                    <option value={7}>Enviar 7 dias antes do Check-in</option>
                                </select>
                            </div>

                            <div className="pt-1">
                                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                                    🌐 Link Público em Nuvem do PDF (Google Drive / Dropbox / Nuvem)
                                </label>
                                <input
                                    type="text"
                                    value={boasVindasPdfUrl}
                                    onChange={e => handleSaveBoasVindasPdfUrl(e.target.value)}
                                    className="w-full h-[36px] bg-white border border-zinc-200 rounded-xl px-3 text-[12px] font-medium text-zinc-900 outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all font-mono"
                                    placeholder="Cole aqui o link público do PDF no Google Drive, Dropbox, etc."
                                />
                                <p className="text-[10px] text-zinc-500 font-medium mt-1">
                                    💡 Cole aqui o link público do Google Drive/Dropbox para que qualquer pessoa consiga abrir o PDF no celular via WhatsApp.
                                </p>
                            </div>

                            <div className="pt-1">
                                <label className="block text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-1.5">
                                    ✏️ Mensagem de Texto (Editável)
                                </label>
                                <textarea
                                    rows={3}
                                    value={boasVindasMessageTemplate}
                                    onChange={e => setBoasVindasMessageTemplate(e.target.value)}
                                    className="w-full bg-white border border-zinc-200 rounded-xl p-2.5 text-[12px] font-medium text-zinc-900 leading-relaxed outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all resize-y"
                                    placeholder="Escreva a mensagem de boas-vindas..."
                                />
                            </div>

                            <div className="flex flex-wrap gap-[8px] pt-[5px]">
                                <a 
                                    href={boasVindasPdfUrl} 
                                    target="_blank" 
                                    rel="noreferrer"
                                    className="h-[34px] px-[13px] bg-white border border-zinc-200 text-zinc-800 rounded-[8px] text-[12px] font-bold flex items-center space-x-[5px] hover:bg-zinc-100 transition-all shadow-2xs"
                                >
                                    <ExternalLink className="w-[13px] h-[13px]" />
                                    <span>Visualizar Boas-Vindas PDF</span>
                                </a>
                                <button type="button" onClick={() => triggerToast('Upload de novo PDF de Boas-Vindas concluído!')} className="h-[34px] px-[13px] bg-zinc-900 text-white rounded-[8px] text-[12px] font-bold flex items-center space-x-[5px] hover:bg-zinc-800 transition-all shadow-2xs">
                                    <Upload className="w-[13px] h-[13px]" />
                                    <span>Alterar PDF</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* REGRAS DE CONVIVÊNCIA E PETS */}
                    <div className="pt-3 border-t border-zinc-100 grid grid-cols-1 md:grid-cols-3 gap-[13px]">
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[12px] font-medium">Horário do Silêncio</label>
                            <input 
                                type="text" 
                                value={quietHours} 
                                onChange={e => setQuietHours(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[12px] text-zinc-900 outline-none font-semibold"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[12px] font-medium">Política de Animais (Pets)</label>
                            <input 
                                type="text" 
                                value={petPolicy} 
                                onChange={e => setPetPolicy(e.target.value)}
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[12px] text-zinc-900 outline-none font-semibold"
                            />
                        </div>
                        <div>
                            <label className="block text-zinc-500 mb-[5px] text-[12px] font-medium">🎒 Lista do que o Hóspede Precisa Levar</label>
                            <input 
                                type="text" 
                                defaultValue="Lençóis, fronhas, toalhas e artigos de higiene."
                                className="w-full h-[34px] bg-zinc-50 border border-zinc-200 rounded-[13px] px-[13px] text-[12px] font-semibold text-zinc-900 outline-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-[13px]">
                    <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                        <button 
                            type="button"
                            onClick={() => {
                                alert(`[DISPARO TESTE WTS - MENSAGEM 1 (CONTRATO)]\n\n${contractMessageTemplate}\n\n📎 PDF Anexo: ${contractPdfUrl}`);
                                triggerToast('Mensagem 1 (Contrato PDF) enviada!');
                            }}
                            className="h-[40px] px-[15px] bg-zinc-900 hover:bg-zinc-800 text-white rounded-[13px] text-[11px] font-bold flex items-center space-x-[6px] transition-all shadow-2xs"
                        >
                            <span>📄 Testar Envio: PDF do Contrato</span>
                        </button>

                        <button 
                            type="button"
                            onClick={() => {
                                alert(`[DISPARO TESTE WTS - MENSAGEM 2 (BOAS-VINDAS)]\n\n${boasVindasMessageTemplate}\n\n📎 PDF Anexo: ${boasVindasPdfUrl}`);
                                triggerToast('Mensagem 2 (Boas-Vindas PDF - 3 dias pré-checkin) enviada!');
                            }}
                            className="h-[40px] px-[15px] bg-slate-800 hover:bg-slate-900 text-white rounded-[13px] text-[11px] font-bold flex items-center space-x-[6px] transition-all shadow-2xs"
                        >
                            <span>🌴 Testar Envio: PDF Boas-Vindas (T-3 dias)</span>
                        </button>
                    </div>

                    <button type="submit" className="w-full sm:w-auto h-[44px] px-[34px] bg-emerald-800 hover:bg-emerald-900 text-white rounded-[13px] text-[13px] font-extrabold flex items-center justify-center space-x-[8px] shadow-lg transition-all">
                        <Check className="w-[15px] h-[15px]" />
                        <span>Salvar Configurações de Mensagens</span>
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RegrasCasasPage;
