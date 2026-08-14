import React, { useState } from 'react';
import { apiClient } from '../../../../core/api/apiClient';

interface OpportunityModalProps {
    isOpen: boolean;
    opportunity: any;
    onClose: () => void;
    showFinancialNumbers?: boolean;
}

export const OpportunityModal: React.FC<OpportunityModalProps> = ({ isOpen, opportunity, onClose, showFinancialNumbers = true }) => {
    const [isLoading, setIsLoading] = useState(false);

    if (!isOpen || !opportunity) return null;

    const details = opportunity.details || {};
    const quadrantLabel = opportunity.quadrant ? opportunity.quadrant.replace('_', ' ') : 'N/A';
    
    // Fallbacks visuais para caso não haja os dados avançados ainda
    const hasDetailedData = Object.keys(details).length > 0;

    const handleGenerateDetail = async () => {
        try {
            setIsLoading(true);
            await apiClient.post(`/ai-assessment/admin/opportunities/${opportunity.id}/detail`);
            // Recarrega a página para buscar os dados atualizados no dashboard
            window.location.reload();
        } catch (error) {
            console.error('Erro ao gerar detalhes:', error);
            alert('Erro ao gerar o detalhamento. Verifique o console ou a API Key.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div 
            className="fixed inset-0 bg-[#020617]/90 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300"
            onClick={onClose}
        >
            <div 
                className="bg-[#0f172a] border border-slate-800 rounded-[28px] w-[95%] max-w-[800px] max-h-[90vh] overflow-y-auto p-8 relative shadow-2xl animate-in zoom-in-95 duration-300 custom-scrollbar"
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
                    <i className="fa-solid fa-xmark text-2xl"></i>
                </button>

                {/* HEADER */}
                <div className="p-6 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl mb-6">
                    <h4 className="text-3xl font-bold text-white mb-2 font-outfit">{opportunity.title}</h4>
                    <div className="flex flex-wrap gap-4 items-center">
                        <p className="text-indigo-400 text-[10px] font-bold uppercase tracking-widest italic flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                            Área: {opportunity.area || 'Consolidado'}
                        </p>
                        <p className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest italic flex items-center gap-2">
                            <i className="fa-solid fa-bolt"></i> {quadrantLabel}
                        </p>
                    </div>
                </div>

                {/* KPIs GRID */}
                {showFinancialNumbers && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">ROI (12m)</span>
                        <span className="text-2xl font-bold text-emerald-400 font-outfit">
                            {details.roi_12_months_percent ? `${details.roi_12_months_percent}%` : 'N/A'}
                        </span>
                    </div>
                    <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">Payback</span>
                        <span className="text-2xl font-bold text-emerald-400 font-outfit">
                            {details.payback_months ? `${details.payback_months} meses` : 'N/A'}
                        </span>
                    </div>
                    <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">Esforço MVP</span>
                        <span className="text-2xl font-bold text-amber-400 font-outfit">
                            {details.estimate_mvp_weeks ? `${details.estimate_mvp_weeks} sem.` : 'N/A'}
                        </span>
                    </div>
                    <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">Custo Est.</span>
                        <span className="text-xl font-bold text-indigo-400 font-outfit">
                            {details.development_cost_range && details.development_cost_range.length === 2 
                                ? `R$ ${details.development_cost_range[0]}k - ${details.development_cost_range[1]}k`
                                : 'N/A'}
                        </span>
                    </div>
                </div>
                )}

                {/* MAIN CONTENT BLOCKS */}
                {hasDetailedData ? (
                    <div className="space-y-6">
                        <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                            <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-indigo-500 pl-3">Problema Resolvido & Valor (Core Value)</h5>
                            {details.problem_solved && (
                                <p className="text-sm text-slate-400 leading-relaxed mb-4">
                                    <strong className="text-slate-300">Problema:</strong> {details.problem_solved}
                                </p>
                            )}
                            {details.core_value && (
                                <p className="text-sm text-slate-400 leading-relaxed">
                                    <strong className="text-slate-300">Solução & Valor:</strong> {details.core_value}
                                </p>
                            )}
                            {details.mvp_description && (
                                <p className="text-sm text-slate-400 leading-relaxed mt-4">
                                    <strong className="text-slate-300">MVP:</strong> {details.mvp_description}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-emerald-500 pl-3">Pré-requisitos Técnicos</h5>
                                {Array.isArray(details.prerequisites) && details.prerequisites.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).length > 0 ? (
                                    <ul className="text-sm text-slate-200 space-y-2 list-disc pl-4 marker:text-slate-500">
                                        {details.prerequisites.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).map((req: any, idx: number) => (
                                            <li key={idx} className="text-slate-200">{typeof req === 'string' ? req : req.description || req.name || JSON.stringify(req)}</li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-slate-500 italic">Não especificados</p>}
                            </div>
                            <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-rose-500 pl-3">Riscos Mapeados</h5>
                                {Array.isArray(details.risks) && details.risks.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).length > 0 ? (
                                    <ul className="text-sm text-slate-200 space-y-2 list-disc pl-4 marker:text-slate-500">
                                        {details.risks.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).map((risk: any, idx: number) => (
                                            <li key={idx} className="text-slate-200">{typeof risk === 'string' ? risk : risk.description || risk.risk || JSON.stringify(risk)}</li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-slate-500 italic">Nenhum risco mapeado</p>}
                            </div>
                        </div>

                        {Array.isArray(details.required_profiles) && details.required_profiles.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).length > 0 && (
                            <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-amber-500 pl-3">Perfis Necessários</h5>
                                <div className="flex flex-wrap gap-2">
                                    {details.required_profiles.filter((r: any) => r && (typeof r === 'string' ? r.trim() !== '' : Object.keys(r).length > 0)).map((prof: any, idx: number) => {
                                        const label = typeof prof === 'string' ? prof : (prof.profile || prof.role || JSON.stringify(prof));
                                        return (
                                            <span key={idx} className="px-3 py-1 bg-slate-800 text-slate-300 rounded text-[11px]">
                                                {label}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                        
                        {details.estimate_justification && (
                            <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-indigo-500 pl-3">Justificativa da Estimativa</h5>
                                <p className="text-sm text-slate-400 leading-relaxed italic">
                                    "{details.estimate_justification}"
                                </p>
                            </div>
                        )}
                        {details.annual_financial_gain_brl_note && (
                            <div className="p-5 bg-slate-900/50 border border-slate-800 rounded-2xl">
                                <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-emerald-500 pl-3">Nota de Ganhos Financeiros</h5>
                                <p className="text-sm text-slate-400 leading-relaxed italic">
                                    "{details.annual_financial_gain_brl_note}"
                                </p>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="p-8 text-center bg-slate-900/30 rounded-2xl border border-slate-800 border-dashed">
                        {isLoading ? (
                            <div className="animate-pulse">
                                <i className="fa-solid fa-circle-notch fa-spin text-4xl text-indigo-500 mb-4"></i>
                                <p className="text-indigo-400 text-sm mb-6">Analisando e gerando detalhamento tático via IA... Aguarde.</p>
                            </div>
                        ) : (
                            <>
                                <i className="fa-solid fa-robot text-4xl text-slate-600 mb-4"></i>
                                {opportunity.isConsolidated === false ? (
                                    <p className="text-slate-400 text-sm mb-6">
                                        Esta é uma oportunidade primária e ainda não foi consolidada. O detalhamento automático via IA só está disponível para oportunidades aglutinadas e consolidadas no dashboard executivo.
                                    </p>
                                ) : (
                                    <>
                                        <p className="text-slate-400 text-sm mb-6">O detalhamento aprofundado via IA ainda não foi gerado para esta oportunidade consolidada.</p>
                                        <button 
                                            onClick={handleGenerateDetail}
                                            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(79,70,229,0.3)] text-xs uppercase tracking-widest"
                                        >
                                            GERAR DETALHAMENTO COM IA
                                        </button>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                )}

                <div className="mt-8">
                    <button 
                        onClick={onClose}
                        className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all shadow-2xl shadow-slate-900/20 text-xs uppercase tracking-widest"
                    >
                        FECHAR DETALHAMENTO
                    </button>
                </div>
            </div>
        </div>
    );
};
