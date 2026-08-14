import React, { useState, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';

interface OpportunitiesModalProps {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    showFinancialNumbers?: boolean;
}

export const OpportunitiesModal: React.FC<OpportunitiesModalProps> = ({ isOpen, title, onClose, showFinancialNumbers = true }) => {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<{ items: any[], total: number, pages: number }>({ items: [], total: 0, pages: 0 });
    const [loading, setLoading] = useState(false);
    const [selectedOpportunity, setSelectedOpportunity] = useState<any | null>(null);

    useEffect(() => {
        if (isOpen) {
            loadOpportunitiesData();
        }
    }, [isOpen, page, search]);

    const loadOpportunitiesData = async () => {
        try {
            setLoading(true);
            const result = await aiAssessmentApi.getOpportunities(search, page);
            setData(result);
            
            // Auto-selecionar a primeira oportunidade se disponível
            if (result.items && result.items.length > 0) {
                const currentStillExists = result.items.find((item: any) => item.id === selectedOpportunity?.id);
                if (!currentStillExists) {
                    setSelectedOpportunity(result.items[0]);
                } else {
                    setSelectedOpportunity(currentStillExists);
                }
            } else {
                setSelectedOpportunity(null);
            }
        } catch (error) {
            console.error('Erro ao carregar oportunidades', error);
        } finally {
            setLoading(false);
        }
    };

    const getAiTypeLabel = (type: string) => {
        const mapping: Record<string, string> = {
            assistente_operacional: 'Assistente Operacional',
            gerador_conteudo: 'Geração de Conteúdo',
            extrator_dados: 'Extração de Dados',
            agente_decisao: 'Agente Decisor',
            copiloto_codigo: 'Copiloto de Código',
            automacao_processo: 'Automação de Processo',
            analise_sentimento: 'Análise de Sentimentos',
            classificador: 'Classificador Inteligente',
            previsao_demanda: 'Previsão de Demanda',
        };
        return mapping[type] || type.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
    };

    const getAiTypeColor = (type: string) => {
        const mapping: Record<string, string> = {
            assistente_operacional: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
            gerador_conteudo: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
            extrator_dados: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
            agente_decisao: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
            copiloto_codigo: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
            automacao_processo: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        };
        return mapping[type] || 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    };

    const getPriorityLabel = (priority: string) => {
        const mapping: Record<string, string> = {
            alta: 'Prioridade Alta',
            media: 'Prioridade Média',
            baixa: 'Prioridade Baixa',
        };
        return mapping[priority] || priority.replace(/\b\w/g, c => c.toUpperCase());
    };

    const getPriorityColor = (priority: string) => {
        const mapping: Record<string, string> = {
            alta: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
            media: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
            baixa: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
        };
        return mapping[priority] || 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    };

    const renderProgressStars = (score: number) => {
        // Normalizar caso a escala seja de 1 a 10
        const normalized = score > 5 ? Math.round(score / 2) : score;
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            stars.push(
                <i 
                    key={i} 
                    className={`fa-solid fa-circle text-[8px] mr-1 ${
                        i <= normalized ? 'text-indigo-400' : 'text-slate-700'
                    }`}
                ></i>
            );
        }
        return <div className="flex items-center">{stars}</div>;
    };

    const formatCurrency = (value: number) => {
        if (!value) return 'R$0/ano';
        if (value >= 1_000_000) return `R$ ${(value / 1_000_000).toFixed(1)}M/ano`;
        if (value >= 1_000) return `R$ ${(value / 1_000).toFixed(0)}K/ano`;
        return `R$ ${value.toFixed(0)}/ano`;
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
                        <p className="text-xs text-slate-500 mt-1">Auditando e priorizando oportunidades de IA geradas a partir de fricções e gargalos mapeados.</p>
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
                            placeholder="Buscar oportunidade por título, descrição, tipo de IA ou área..." 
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
                                <div className="text-center p-12 text-slate-500 italic text-sm">Nenhuma oportunidade de IA identificada.</div>
                            ) : (
                                data.items.map((item) => (
                                    <div 
                                        key={item.id} 
                                        onClick={() => setSelectedOpportunity(item)}
                                        className={`p-3.5 rounded-xl border transition-all cursor-pointer text-left group ${
                                            selectedOpportunity?.id === item.id 
                                            ? 'bg-indigo-600/10 border-indigo-500/60 shadow-lg shadow-indigo-600/5'
                                            : 'bg-slate-900/40 border-slate-800/60 hover:border-slate-700/80'
                                        }`}
                                    >
                                        <div className="flex justify-between items-start gap-2">
                                            <span className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold border uppercase tracking-wider ${getAiTypeColor(item.aiType)}`}>
                                                {getAiTypeLabel(item.aiType)}
                                            </span>
                                            <span className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">
                                                {item.area}
                                            </span>
                                        </div>
                                        <h5 className="text-xs text-white font-bold mt-2 font-outfit truncate">
                                            {item.title}
                                        </h5>
                                        <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                            {item.description}
                                        </p>
                                        <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/40">
                                            <div className="flex items-center text-[10px] text-slate-500">
                                                <span className="mr-1.5 uppercase font-bold text-[8px] tracking-wider">Impacto:</span>
                                                <span className="font-bold text-slate-400 mr-2">{item.estimatedImpact}/5</span>
                                                <div className="w-12 bg-slate-800 h-1 rounded-full overflow-hidden">
                                                    <div 
                                                        className="bg-indigo-500 h-full rounded-full" 
                                                        style={{ width: `${(item.estimatedImpact / 5) * 100}%` }}
                                                    ></div>
                                                </div>
                                            </div>
                                            {showFinancialNumbers && item.monthlyHoursSaving > 0 && (
                                                <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                                    <i className="fa-solid fa-bolt text-[9px]"></i>
                                                    +{item.monthlyHoursSaving}h/mês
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
                                {page} de {data.pages} • {data.total} oportunidades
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
                        {selectedOpportunity ? (
                            <div className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar text-left">
                                {/* Detail Header */}
                                <div>
                                    <div className="flex justify-between items-center flex-wrap gap-2">
                                        <div className="flex gap-2">
                                            <span className={`px-3 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getAiTypeColor(selectedOpportunity.aiType)}`}>
                                                {getAiTypeLabel(selectedOpportunity.aiType)}
                                            </span>
                                            <span className={`px-3 py-1 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getPriorityColor(selectedOpportunity.priority)}`}>
                                                {getPriorityLabel(selectedOpportunity.priority)}
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider bg-slate-900/80 px-3 py-1 rounded-lg border border-slate-800">
                                            {selectedOpportunity.area} • {selectedOpportunity.role}
                                        </div>
                                    </div>
                                    <h4 className="text-xl font-bold font-outfit text-white tracking-tight mt-4 leading-snug">
                                        {selectedOpportunity.title}
                                    </h4>
                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
                                        Identificada com: <span className="text-indigo-400">{selectedOpportunity.participantName}</span>
                                    </p>
                                </div>

                                {/* Description Card */}
                                <div className="p-5 bg-slate-950/40 rounded-2xl border border-slate-800/60 leading-relaxed shadow-sm">
                                    <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-2">Justificativa Estratégica:</div>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        "{selectedOpportunity.description}"
                                    </p>
                                </div>

                                {/* ROI Glowing Panels (Split Cards) */}
                                {showFinancialNumbers && (
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Monthly hours saved */}
                                    {selectedOpportunity.monthlyHoursSaving > 0 ? (
                                        <div className="p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/20 flex flex-col justify-center items-center">
                                            <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-widest mb-1.5">Eficiência Operacional</span>
                                            <span className="text-2xl font-bold text-emerald-400 font-outfit flex items-center gap-1.5">
                                                <i className="fa-solid fa-clock text-lg"></i>
                                                +{selectedOpportunity.monthlyHoursSaving}h <span className="text-xs text-slate-500">/ mês</span>
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-slate-950/20 rounded-xl border border-slate-800/40 flex flex-col justify-center items-center text-slate-500 italic text-[11px]">
                                            Eficiência em horas não estimada
                                        </div>
                                    )}

                                    {/* Financial Return */}
                                    {selectedOpportunity.estimatedFinancialGain > 0 ? (
                                        <div className="p-4 bg-indigo-500/5 rounded-xl border border-indigo-500/20 flex flex-col justify-center items-center">
                                            <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest mb-1.5">Retorno Financeiro Estimado</span>
                                            <span className="text-2xl font-bold text-indigo-400 font-outfit flex items-center gap-1.5">
                                                <i className="fa-solid fa-coins text-lg"></i>
                                                {formatCurrency(selectedOpportunity.estimatedFinancialGain)}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="p-4 bg-slate-950/20 rounded-xl border border-slate-800/40 flex flex-col justify-center items-center text-slate-500 italic text-[11px]">
                                            ROI financeiro não mensurado
                                        </div>
                                    )}
                                </div>
                                )}

                                {/* Matrix Scoring */}
                                <div className="p-4 bg-slate-950/20 rounded-xl border border-slate-800/40 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Impacto Estimado</span>
                                        {renderProgressStars(selectedOpportunity.estimatedImpact)}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Complexidade de Execução</span>
                                        {renderProgressStars(selectedOpportunity.executionComplexity)}
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Viabilidade Técnica</span>
                                        {renderProgressStars(selectedOpportunity.viability)}
                                    </div>
                                </div>

                                {/* Implementation Recommendation */}
                                <div className="p-5 bg-slate-900/60 rounded-2xl border border-slate-800/80 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl"></div>
                                    <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest mb-2 flex items-center gap-1.5">
                                        <i className="fa-solid fa-microchip text-xs"></i>
                                        Recomendação de Implementação da IA:
                                    </div>
                                    <p className="text-sm text-slate-300 leading-relaxed">
                                        {selectedOpportunity.implementationRecommendation}
                                    </p>
                                </div>

                                {/* Confidence Score Pillbox */}
                                {showFinancialNumbers && (
                                <div className="p-4 bg-slate-950/30 rounded-xl border border-slate-800/40 flex justify-between items-center">
                                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
                                        <i className="fa-solid fa-robot text-slate-400 text-xs"></i>
                                        Confiança do Modelo de IA
                                    </span>
                                    <span className="text-sm font-bold font-outfit text-indigo-400">
                                        {Math.round(selectedOpportunity.aiConfidence * 100)}% de viabilidade
                                    </span>
                                </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex-grow flex flex-col items-center justify-center text-slate-500 py-12 px-6">
                                <i className="fa-solid fa-circle-info text-4xl mb-3 text-slate-700"></i>
                                <p className="text-sm font-medium">Nenhuma oportunidade selecionada.</p>
                                <p className="text-xs text-slate-600 mt-1">Selecione uma oportunidade de IA na lista esquerda para visualizar a análise preditiva detalhada.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
