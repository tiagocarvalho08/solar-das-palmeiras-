import React, { useState, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';

interface PainsModalProps {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    showFinancialNumbers?: boolean;
}

export const PainsModal: React.FC<PainsModalProps> = ({ isOpen, title, onClose, showFinancialNumbers = true }) => {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<{ items: any[], total: number, pages: number }>({ items: [], total: 0, pages: 0 });
    const [loading, setLoading] = useState(false);
    const [selectedPain, setSelectedPain] = useState<any | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadPainsData();
        }
    }, [isOpen, page, search]);

    const loadPainsData = async () => {
        try {
            setLoading(true);
            const result = await aiAssessmentApi.getPains(search, page);
            setData(result);
            // Auto-selecionar o primeiro item se disponível e se nenhum estiver selecionado
            if (result.items && result.items.length > 0) {
                // Manter a seleção caso a dor continue existindo no novo resultado, senão pega a primeira
                const currentStillExists = result.items.find((item: any) => item.id === selectedPain?.id);
                if (!currentStillExists) {
                    setSelectedPain(result.items[0]);
                } else {
                    setSelectedPain(currentStillExists);
                }
            } else {
                setSelectedPain(null);
            }
        } catch (error) {
            console.error('Erro ao carregar dores', error);
        } finally {
            setLoading(false);
        }
    };

    const getCategoryLabel = (category: string) => {
        const mapping: Record<string, string> = {
            retrabalho: 'Retrabalho',
            atividade_manual: 'Atividade Manual',
            dependencia: 'Dependência de Pessoas',
            espera: 'Tempo de Espera',
            falta_de_informacao: 'Falta de Informação',
            comunicacao: 'Falha de Comunicação',
            aprovacao_manual: 'Aprovação Manual',
            sistemas_desconectados: 'Sistemas Desconectados',
            planilhas: 'Planilhas Sombra',
            erro_humano: 'Risco de Erro Humano',
            falta_de_padrao: 'Falta de Padrão',
            shadow_ai: 'Shadow AI',
            falta_talento: 'Falta de Talento',
            resistencia_cultural: 'Resistência Cultural',
            poc_sem_escala: 'PoC sem Escala',
            compliance_risk: 'Risco de Compliance',
        };
        return mapping[category] || category.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
    };

    const getCategoryColor = (category: string) => {
        const mapping: Record<string, string> = {
            retrabalho: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
            atividade_manual: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
            dependencia: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
            espera: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
            falta_de_informacao: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
            comunicacao: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
            planilhas: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
            erro_humano: 'bg-red-500/10 text-red-400 border-red-500/20',
            compliance_risk: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
        };
        return mapping[category] || 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    };

    const renderProgressStars = (score: number) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <i 
                    key={i} 
                    className={`fa-solid fa-circle text-[8px] mr-1 ${
                        i <= score ? 'text-indigo-400' : 'text-slate-700'
                    }`}
                ></i>
            );
        }
        return <div className="flex items-center">{stars}</div>;
    };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 bg-[#020617]/90 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300"
            onClick={onClose}
        >
            <div 
                className="relative bg-[#0f172a] border border-slate-800 rounded-[28px] w-[95%] max-w-[1100px] h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-8 pb-4 flex justify-between items-start">
                    <div>
                        <h3 className="text-2xl font-bold font-outfit text-white tracking-tight">{title}</h3>
                        <p className="text-xs text-slate-500 mt-1">Auditando gargalos operacionais e dores de processos declaradas.</p>
                    </div>
                    <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                        <i className="fa-solid fa-xmark text-2xl"></i>
                    </button>
                </div>

                {/* Search */}
                <div className="px-8 mb-4">
                    <div className="relative">
                        <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"></i>
                        <input 
                            type="text" 
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Buscar dor por descrição, categoria ou área..." 
                            className="w-full bg-[#020617] border border-slate-800 rounded-xl py-3 px-12 text-sm text-white focus:border-indigo-500 outline-none transition-all"
                        />
                    </div>
                </div>

                {/* Main Content Area (Two Columns) */}
                <div className="flex-grow flex overflow-hidden px-8 pb-6 gap-6">
                    {/* Left Column - List */}
                    <div className="w-[45%] shrink-0 flex flex-col bg-slate-950/40 rounded-2xl border border-slate-800/80 overflow-hidden">
                        <div className="flex-grow overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
                            {loading ? (
                                <div className="flex justify-center p-12">
                                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                            ) : data.items.length === 0 ? (
                                <div className="text-center p-12 text-slate-500 italic text-sm">Nenhuma dor encontrada.</div>
                            ) : (
                                data.items.map((item) => (
                                    <div 
                                        key={item.id} 
                                        onClick={() => setSelectedPain(item)}
                                        className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left group ${
                                            selectedPain?.id === item.id 
                                            ? 'bg-indigo-600/10 border-indigo-500/60 shadow-lg shadow-indigo-600/5'
                                            : 'bg-slate-900/40 border-slate-800/60 hover:border-slate-700/80'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start gap-2">
                                            <span className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold border uppercase tracking-wider ${getCategoryColor(item.category)}`}>
                                                {getCategoryLabel(item.category)}
                                            </span>
                                            <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">
                                                {item.area}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-300 font-medium mt-2 line-clamp-2 leading-relaxed">
                                            {item.description}
                                        </p>
                                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/40">
                                            <div className="flex items-center text-[10px] text-slate-500">
                                                <span className="mr-1.5 uppercase font-bold text-[8px] tracking-wider">Impacto:</span>
                                                <span className="font-bold text-slate-400 mr-2">{item.impact}/5</span>
                                                <div className="w-12 bg-slate-800 h-1 rounded-full overflow-hidden">
                                                    <div 
                                                        className="bg-indigo-500 h-full rounded-full" 
                                                        style={{ width: `${(item.impact / 5) * 100}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                            {showFinancialNumbers && item.lostTimeHoursMonth > 0 && (
                                                <span className="text-[10px] font-bold text-amber-400 flex items-center gap-1">
                                                    <i className="fa-solid fa-clock text-[9px]"></i>
                                                    {item.lostTimeHoursMonth}h/mês
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Pagination */}
                        <div className="p-4 border-t border-slate-800/80 bg-slate-950/20 flex justify-between items-center">
                            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                                {page} de {data.pages} • {data.total} dores
                            </span>
                            <div className="flex gap-1.5">
                                <button 
                                    disabled={page === 1}
                                    onClick={() => setPage(p => p - 1)}
                                    className="p-1.5 px-3 bg-slate-800 rounded-lg text-[9px] font-bold text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-slate-700"
                                >
                                    <i className="fa-solid fa-chevron-left"></i>
                                </button>
                                <button 
                                    disabled={page >= data.pages}
                                    onClick={() => setPage(p => p + 1)}
                                    className="p-1.5 px-3 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-lg text-[9px] font-bold hover:bg-indigo-500/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                                >
                                    <i className="fa-solid fa-chevron-right"></i>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Detail */}
                    <div className="flex-grow min-w-0 bg-slate-900/20 rounded-2xl border border-slate-800/80 flex flex-col overflow-hidden relative">
                        {selectedPain ? (
                            <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar text-left">
                                {/* Detail Header */}
                                <div>
                                    <div className="flex justify-between items-center flex-wrap gap-2">
                                        <span className={`px-3 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getCategoryColor(selectedPain.category)}`}>
                                            {getCategoryLabel(selectedPain.category)}
                                        </span>
                                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider bg-slate-900/80 px-3 py-1 rounded-lg border border-slate-800">
                                            {selectedPain.area} • {selectedPain.role}
                                        </div>
                                    </div>
                                    <h4 className="text-lg font-bold font-outfit text-white tracking-tight mt-4 leading-snug">
                                        Detalhamento do Gargalo
                                    </h4>
                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
                                        Declarado por: <span className="text-indigo-400">{selectedPain.participantName}</span>
                                    </p>
                                </div>

                                {/* Description Card */}
                                <div className="p-5 bg-slate-950/40 rounded-2xl border border-slate-800/60 leading-relaxed shadow-sm">
                                    <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-2">Relato da Dor:</div>
                                    <p className="text-sm text-slate-300">
                                        "{selectedPain.description}"
                                    </p>
                                </div>

                                {/* Metrics Panels (Split Cards) */}
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Left metrics */}
                                    <div className="p-4 bg-slate-950/20 rounded-xl border border-slate-800/40 space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Impacto Operacional</span>
                                            {renderProgressStars(selectedPain.impact)}
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Frequência Relatada</span>
                                            {renderProgressStars(selectedPain.frequency)}
                                        </div>
                                    </div>

                                    {/* Right metrics */}
                                    {showFinancialNumbers && (
                                        selectedPain.lostTimeHoursMonth > 0 ? (
                                            <div className="p-4 bg-amber-500/5 rounded-xl border border-amber-500/20 flex flex-col justify-center items-center">
                                                <span className="text-[9px] text-amber-500/80 font-bold uppercase tracking-widest mb-1.5">Desperdício Estimado</span>
                                                <span className="text-2xl font-bold text-amber-400 font-outfit flex items-center gap-1.5">
                                                    <i className="fa-solid fa-hourglass-half text-lg animate-pulse"></i>
                                                    {selectedPain.lostTimeHoursMonth}h <span className="text-xs text-slate-500">/ mês</span>
                                                </span>
                                            </div>
                                        ) : (
                                            <div className="p-4 bg-slate-950/20 rounded-xl border border-slate-800/40 flex flex-col justify-center items-center text-slate-500 italic text-[11px]">
                                                Desperdício de horas não mensurado
                                            </div>
                                        )
                                    )}
                                </div>

                                {/* Suspected Root Cause */}
                                <div className="p-5 bg-slate-900/60 rounded-2xl border border-slate-800/80 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl"></div>
                                    <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <i className="fa-solid fa-microchip-vision text-xs"></i>
                                        Causa Raiz Identificada pela IA:
                                    </div>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        {selectedPain.suspectedRootCause}
                                    </p>
                                </div>

                                {/* Evidence Quote */}
                                {selectedPain.evidenceQuote && (
                                <div className="p-5 bg-slate-900/60 rounded-2xl border border-slate-800/80 relative overflow-hidden group">
                                    <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <i className="fa-solid fa-quote-left text-xs"></i>
                                        Evidência na Transcrição:
                                    </div>
                                    <p className="text-sm text-slate-300 italic leading-relaxed">
                                        "{selectedPain.evidenceQuote}"
                                    </p>
                                </div>
                                )}

                                {/* Metadata Pillbox */}
                                <div className="flex gap-4">
                                    <div className="flex-1 p-3 bg-slate-950/20 rounded-xl border border-slate-800/30 text-center">
                                        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Emoção Capturada</div>
                                        <span className="text-xs font-bold text-slate-300 capitalize">
                                            {selectedPain.detectedEmotion}
                                        </span>
                                    </div>
                                    <div className="flex-1 p-3 bg-slate-950/20 rounded-xl border border-slate-800/30 text-center">
                                        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">Impacto Intersetorial</div>
                                        <span className={`text-xs font-bold ${selectedPain.involvesOtherAreas ? 'text-rose-400' : 'text-slate-400'}`}>
                                            {selectedPain.involvesOtherAreas ? '⚠️ Envolve Outras Áreas' : 'Apenas Interno'}
                                        </span>
                                    </div>
                                    {selectedPain.canonicalPainId && (
                                    <div className="flex-1 p-3 bg-slate-950/20 rounded-xl border border-slate-800/30 text-center">
                                        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1">ID Canônico</div>
                                        <span className="text-xs font-bold text-slate-300">
                                            {selectedPain.canonicalPainId}
                                        </span>
                                    </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex-grow flex flex-col items-center justify-center text-slate-500 py-12 px-6">
                                <i className="fa-solid fa-circle-info text-4xl mb-3 text-slate-700"></i>
                                <p className="text-sm font-medium">Nenhum gargalo selecionado.</p>
                                <p className="text-xs text-slate-600 mt-1">Selecione uma dor operacional na lista esquerda para ver os detalhes ricos analisados.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
