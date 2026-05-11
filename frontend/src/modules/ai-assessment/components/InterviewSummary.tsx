import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { aiAssessmentApi } from '../api/aiAssessmentApi';
import { toast } from 'react-toastify';

export const InterviewSummary: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            loadSummary();
        }
    }, [id]);

    const loadSummary = async () => {
        try {
            setLoading(true);
            const result = await aiAssessmentApi.getSummary(id!);
            setData(result);
        } catch (error) {
            toast.error('Erro ao carregar o resumo da entrevista.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#020617] text-white">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-400 animate-pulse font-medium">Sincronizando modelos neurais...</p>
            </div>
        );
    }

    if (!data || !data.interview) {
        return <div className="h-screen w-screen flex items-center justify-center bg-[#020617] text-white">Resumo não encontrado.</div>;
    }

    const { interview, pains, frictions, opportunities, maturity, insights } = data;

    return (
        <div className="min-h-screen w-full bg-[#020617] text-slate-200 font-sans selection:bg-indigo-500/30">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;600;700&display=swap');
                
                .font-outfit { font-family: 'Outfit', sans-serif; }
                
                .glass-card {
                    background: #0f172a;
                    border: 1px solid #1e293b;
                    border-radius: 16px;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    position: relative;
                    overflow: hidden;
                }
                
                .glass-card:hover {
                    border-color: #334155;
                    transform: translateY(-4px);
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2);
                }
                
                .glass-card::before {
                    content: '';
                    position: absolute;
                    top: 0; left: 0; width: 100%; height: 4px;
                    background: linear-gradient(90deg, #6366f1, transparent);
                    opacity: 0; transition: opacity 0.3s;
                }
                
                .glass-card:hover::before { opacity: 1; }

                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .animate-slide-up {
                    animation: slideUp 0.6s ease-out forwards;
                }

                .bg-radial-gradient {
                    background-image: 
                        radial-gradient(circle at 0% 0%, rgba(99, 102, 241, 0.15) 0%, transparent 35%),
                        radial-gradient(circle at 100% 100%, rgba(79, 70, 229, 0.1) 0%, transparent 35%);
                }

                .friction-line {
                    flex-grow: 1; height: 2px;
                    position: relative; margin: 0 1rem;
                    background-image: linear-gradient(90deg, #ef4444 50%, transparent 50%);
                    background-size: 10px 100%;
                }
            `}</style>

            <div className="bg-radial-gradient min-h-screen p-6 md:p-12">
                <div className="max-w-7xl mx-auto">
                    
                    {/* Header */}
                    <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 pb-6 border-b border-slate-800 animate-slide-up">
                        <div className="header-info">
                            <h1 className="text-3xl font-bold font-outfit bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                                Diagnóstico AI Assessment
                            </h1>
                            <p className="text-slate-400 mt-1 font-medium">
                                Consolidado Estruturado: {interview.interviewee_name} ({interview.department || 'Área não informada'})
                            </p>
                        </div>
                        <div className="flex items-center gap-4 mt-4 md:mt-0">
                            <span className="px-4 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold tracking-wider uppercase">
                                Protocolo #{interview.id.substring(0, 6).toUpperCase()}
                            </span>
                            <button 
                                onClick={() => window.print()}
                                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg transition-all shadow-lg shadow-indigo-600/20 text-sm"
                            >
                                <i className="fa-solid fa-file-pdf mr-2"></i> EXPORTAR PDF
                            </button>
                        </div>
                    </header>

                    <div className="grid grid-cols-12 gap-6">
                        
                        {/* Resumo Executivo */}
                        <div className="glass-card col-span-12 lg:col-span-8 p-7 animate-slide-up [animation-delay:0.1s]">
                            <div className="flex justify-between items-start mb-6">
                                <h3 className="text-xl font-bold font-outfit text-white">Resumo Executivo</h3>
                                <span className="px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold uppercase tracking-widest">
                                    Impacto {interview.overload_index >= 7 ? 'Crítico' : 'Moderado'}
                                </span>
                            </div>
                            <p className="text-lg text-slate-300 leading-relaxed font-medium">
                                {interview.executive_summary || "Análise semântica pendente."}
                            </p>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10">
                                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center">
                                    <span className="block text-3xl font-bold text-indigo-400">{interview.overload_index}/10</span>
                                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Sobrecarga</span>
                                </div>
                                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center">
                                    <span className="block text-3xl font-bold text-indigo-400">{interview.rework_index}/10</span>
                                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Retrabalho</span>
                                </div>
                                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center">
                                    <span className="block text-3xl font-bold text-indigo-400">{interview.dependency_index}/10</span>
                                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Dependência</span>
                                </div>
                                <div className="p-4 bg-white/5 border border-white/10 rounded-xl text-center">
                                    <span className="block text-3xl font-bold text-indigo-400">{interview.ai_maturity_index}/10</span>
                                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mt-1">Maturidade IA</span>
                                </div>
                            </div>
                        </div>

                        {/* Maturidade IA */}
                        <div className="glass-card col-span-12 lg:col-span-4 p-7 animate-slide-up [animation-delay:0.2s]">
                            <h3 className="text-xl font-bold font-outfit text-white mb-1">Maturidade em IA</h3>
                            <p className="text-slate-500 text-xs font-medium mb-8 uppercase tracking-tighter">Índice baseado em 7 pilares estruturais</p>
                            
                            <div className="space-y-6">
                                {[
                                    { label: 'Uso de IA Atual', value: maturity?.current_ai_usage || 0 },
                                    { label: 'Dados Estruturados', value: maturity?.structured_data || 0 },
                                    { label: 'Integração', value: maturity?.systems_integration || 0 },
                                    { label: 'Padronização', value: maturity?.process_standardization || 0 },
                                    { label: 'Abertura Cultural', value: maturity?.cultural_openness || 0 },
                                ].map((m, idx) => (
                                    <div key={idx} className="w-full">
                                        <div className="flex justify-between text-xs font-bold mb-2">
                                            <span className="text-slate-400 uppercase tracking-tighter">{m.label}</span>
                                            <span className="text-white">{m.value * 10}%</span>
                                        </div>
                                        <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all duration-1000 ease-out" 
                                                style={{ width: `${m.value * 10}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Oportunidades */}
                        <div className="glass-card col-span-12 p-7 animate-slide-up [animation-delay:0.3s]">
                            <div className="flex justify-between items-center mb-8">
                                <div>
                                    <h3 className="text-xl font-bold font-outfit text-white">Oportunidades de IA Priorizadas</h3>
                                    <p className="text-slate-500 text-sm mt-1">Sugestões geradas por extração semântica profunda</p>
                                </div>
                            </div>
                            
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-slate-800">
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Projeto Sugerido</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Tipo de Solução</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Prioridade</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Impacto</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">ROI Est.</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/50">
                                        {opportunities.map((opt: any, idx: number) => (
                                            <tr key={idx} className="hover:bg-white/[0.02] transition-colors">
                                                <td className="py-5 px-4"><strong className="text-slate-200">{opt.title}</strong></td>
                                                <td className="py-5 px-4 text-sm text-slate-400">{opt.ai_type?.replace('_', ' ')}</td>
                                                <td className="py-5 px-4">
                                                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase border ${
                                                        opt.priority === 'alta' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 
                                                        opt.priority === 'media' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 
                                                        'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                                    }`}>
                                                        {opt.priority}
                                                    </span>
                                                </td>
                                                <td className="py-5 px-4 font-bold text-white text-sm">{opt.estimated_impact}/5</td>
                                                <td className="py-5 px-4 text-indigo-400 font-bold text-sm">{(opt.viability * 1.5).toFixed(1)}x</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Dores */}
                        <div className="glass-card col-span-12 md:col-span-6 p-7 animate-slide-up [animation-delay:0.4s]">
                            <h3 className="text-xl font-bold font-outfit text-white mb-8">Principais Dores Operacionais</h3>
                            <div className="space-y-6">
                                {pains.map((pain: any, idx: number) => (
                                    <div key={idx} className="flex gap-4 items-start">
                                        <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-lg flex-shrink-0">
                                            {idx % 2 === 0 ? '🚫' : '⏳'}
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-200">{pain.category}</p>
                                            <p className="text-sm text-slate-400 leading-relaxed mt-1">{pain.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            {insights.length > 0 && (
                                <div className="mt-8 p-4 bg-indigo-500/5 border-l-4 border-indigo-500 rounded-r-lg">
                                    <p className="text-sm italic text-slate-400">"{insights[0].description}"</p>
                                </div>
                            )}
                        </div>

                        {/* Fricções */}
                        <div className="glass-card col-span-12 md:col-span-6 p-7 animate-slide-up [animation-delay:0.5s]">
                            <h3 className="text-xl font-bold font-outfit text-white mb-6">Fricções Interdepartamentais</h3>
                            <div className="bg-white/[0.03] rounded-2xl p-6 mb-6">
                                {frictions.length > 0 ? (
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="text-center w-24">
                                            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-xl mx-auto mb-2">📦</div>
                                            <p className="text-[10px] font-bold uppercase text-slate-300">{frictions[0].origin_area}</p>
                                        </div>
                                        <div className="friction-line flex items-center justify-center">
                                            <span className="absolute -top-6 text-[10px] text-rose-500 font-bold uppercase bg-[#0f172a] border border-rose-500/30 px-3 py-1 rounded-md">
                                                Gargalo Operacional
                                            </span>
                                        </div>
                                        <div className="text-center w-24">
                                            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-xl mx-auto mb-2">💰</div>
                                            <p className="text-[10px] font-bold uppercase text-slate-300">{frictions[0].dependent_area}</p>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-center text-slate-500 italic py-4">Nenhuma fricção crítica mapeada.</p>
                                )}
                            </div>
                            <p className="text-slate-300 text-sm leading-relaxed">
                                {frictions.length > 0 
                                    ? frictions[0].dependency_reason 
                                    : "As dependências entre áreas parecem estar sob controle neste setor."}
                            </p>
                        </div>

                    </div>
                    
                    <footer className="mt-16 py-8 border-t border-slate-800 text-center">
                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">
                            AI Assessment Module • SquadForge Intelligence Platform
                        </p>
                    </footer>
                </div>
            </div>
        </div>
    );
};
