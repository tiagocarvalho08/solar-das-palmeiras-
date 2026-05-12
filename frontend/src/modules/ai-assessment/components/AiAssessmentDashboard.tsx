import React, { useState, useEffect } from 'react';
import { aiAssessmentApi } from '../api/aiAssessmentApi';
import { toast } from 'react-toastify';
import type { DashboardDataDto } from '../dto/dashboard-data.dto';
import { StrategicChat } from './dashboard/StrategicChat';
import { AuditModal } from './dashboard/AuditModal';
import { OpportunityModal } from './dashboard/OpportunityModal';

export const AiAssessmentDashboard: React.FC = () => {
    const [data, setData] = useState<DashboardDataDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [auditModal, setAuditModal] = useState<{ open: boolean; title: string }>({ open: false, title: '' });
    const [oppModal, setOppModal] = useState<{ open: boolean; opportunity: any }>({ open: false, opportunity: null });

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            setLoading(true);
            const result = await aiAssessmentApi.getDashboard();
            setData(result);
        } catch (error) {
            toast.error('Erro ao carregar os dados analíticos.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#020617] text-white">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-slate-400 animate-pulse font-medium">Sintetizando inteligência estratégica...</p>
            </div>
        );
    }

    if (!data) return null;

    const { kpis, matrix, friction, maturity, journeys } = data;

    return (
        <div className="h-screen w-full bg-[#020617] text-slate-200 font-sans flex overflow-hidden">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;600;700&display=swap');
                .font-outfit { font-family: 'Outfit', sans-serif; }
                .glass-card {
                    background: #0f172a; border: 1px solid #1e293b; border-radius: 20px;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .glass-card:hover { border-color: #6366f1; transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); }
                .quadrant { border: 1px dashed rgba(71, 85, 105, 0.3); position: relative; }
                .dot { position: absolute; width: 16px; height: 16px; border-radius: 50%; border: 3px solid #fff; cursor: pointer; transition: all 0.2s; z-index: 10; }
                .dot:hover { transform: scale(1.5); box-shadow: 0 0 20px rgba(255,255,255,0.5); }
                .journey-step { position: relative; padding-left: 24px; border-left: 2px solid #1e293b; padding-bottom: 20px; }
                .journey-step::before { content: ''; position: absolute; left: -7px; top: 0; width: 12px; height: 12px; border-radius: 50%; background: #1e293b; }
                .journey-step.ia::before { background: #6366f1; box-shadow: 0 0 10px rgba(99, 102, 241, 0.5); }
                .text-gradient { background: linear-gradient(135deg, #fff 0%, #94a3b8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
            `}</style>

            {/* Dashboard Content - Left Column */}
            <div className="flex-grow overflow-y-auto custom-scrollbar relative">
                <div className="max-w-[1400px] mx-auto p-6 lg:p-10 space-y-10">
                    {/* Header */}
                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 animate-slide-up">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-full border border-indigo-500/20 uppercase tracking-widest">Executive View</span>
                            </div>
                            <h1 className="text-4xl lg:text-5xl font-bold font-outfit text-white tracking-tight">AI Assessment Dashboard</h1>
                            <p className="text-slate-400 mt-2 max-w-2xl">Visão estratégica consolidada para tomada de decisão em IA.</p>
                        </div>
                    </header>

                    {/* KPIs */}
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                        <KpiCard label="Entrevistas" value={kpis.totalInterviews} border="border-indigo-500" onClick={() => setAuditModal({ open: true, title: 'Entrevistas Realizadas' })} />
                        <KpiCard label="Áreas" value={kpis.totalAreas} border="border-slate-600" onClick={() => setAuditModal({ open: true, title: 'Áreas Mapeadas' })} />
                        <KpiCard label="Dores" value={kpis.totalPains} border="border-rose-500" onClick={() => setAuditModal({ open: true, title: 'Dores Identificadas' })} />
                        <KpiCard label="Oportunidades" value={kpis.totalOpportunities} border="border-emerald-500" onClick={() => setAuditModal({ open: true, title: 'Oportunidades de IA' })} />
                        <KpiCard label="Prioritárias" value={kpis.priorityOpportunities} border="border-amber-500" onClick={() => setAuditModal({ open: true, title: 'Iniciativas Prioritárias' })} />
                        <KpiCard label="Maturidade" value={kpis.averageMaturity} border="border-indigo-500" suffix="/5" />
                        <KpiCard label="Fricção" value={kpis.averageFriction} border="border-rose-500" />
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                        {/* Matrix */}
                        <div className="glass-card col-span-12 lg:col-span-8 p-8 animate-slide-up" style={{ animationDelay: '0.2s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-6 text-white">Matriz de Priorização (Value vs Effort)</h3>
                            <div className="relative h-[400px] w-full bg-slate-900/40 rounded-2xl border border-slate-800 overflow-hidden">
                                <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
                                    <div className="quadrant border-r border-b"></div>
                                    <div className="quadrant border-b bg-emerald-500/[0.02]"></div>
                                    <div className="quadrant border-r bg-rose-500/[0.02]"></div>
                                    <div className="quadrant"></div>
                                </div>
                                {matrix.map((opt) => (
                                    <div 
                                        key={opt.id}
                                        className={`dot ${opt.impact === 'HIGH' ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]' : opt.impact === 'MEDIUM' ? 'bg-amber-500' : 'bg-slate-500'}`}
                                        style={{ 
                                            bottom: `${opt.potentialReturn}%`, 
                                            left: `${opt.complexity}%` 
                                        }}
                                        title={opt.title}
                                        onClick={() => setOppModal({ open: true, opportunity: opt })}
                                    />
                                ))}
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-600 uppercase tracking-widest">Complexidade de Execução</div>
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 -rotate-90 text-[9px] font-bold text-slate-600 uppercase tracking-widest">Potencial de Retorno</div>
                            </div>
                        </div>

                        {/* Maturity */}
                        <div className="glass-card col-span-12 lg:col-span-4 p-8 animate-slide-up" style={{ animationDelay: '0.3s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-8 text-white">Maturidade em IA</h3>
                            <div className="space-y-6">
                                {maturity.map((dim, idx) => (
                                    <div key={idx}>
                                        <div className="flex justify-between text-[10px] font-bold mb-2 uppercase tracking-widest text-white">
                                            <span>{dim.dimension}</span>
                                            <span className="text-white">{dim.score}%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-indigo-500 transition-all duration-1000" 
                                                style={{ width: `${dim.score}%`, transitionDelay: `${idx * 0.1}s` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                        {/* Friction */}
                        <div className="glass-card col-span-12 lg:col-span-4 p-8 animate-slide-up" style={{ animationDelay: '0.4s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-6 text-white">Mapa de Fricção (Gargalos)</h3>
                            <div className="space-y-4 custom-scrollbar overflow-y-auto max-h-[350px] pr-2">
                                {friction.map((f, idx) => (
                                    <div key={idx} className="p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                                        <div className="flex justify-between items-center mb-3 text-[10px] font-bold uppercase">
                                            <span className="text-slate-400">{f.sourceArea} ➔ {f.targetArea}</span>
                                            <span className={f.level === 'CRITICAL' ? 'text-rose-500' : 'text-amber-500'}>{f.level}</span>
                                        </div>
                                        <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                                            <div className={`h-full ${f.level === 'CRITICAL' ? 'bg-rose-500' : 'bg-amber-500'}`} style={{ width: `${f.intensity * 10}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Journeys */}
                        <div className="glass-card col-span-12 lg:col-span-8 p-8 animate-slide-up" style={{ animationDelay: '0.5s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-8 text-white">Jornadas Operacionais</h3>
                            <div className="space-y-12">
                                {journeys.slice(0, 1).map((j, idx) => (
                                    <div key={idx}>
                                        <h4 className="text-indigo-400 text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                                            <i className="fa-solid fa-route"></i> {j.processName}
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                            {j.steps.map((step, sIdx) => (
                                                <div key={sIdx} className={`journey-step ${step.hasAiPotential ? 'ia' : ''}`}>
                                                    <h5 className="text-sm font-bold text-slate-200">{step.stepName}</h5>
                                                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{step.description}</p>
                                                    {step.aiBenefit && (
                                                        <div className="mt-3 p-2 bg-indigo-500/10 border border-indigo-500/20 rounded text-[9px] text-indigo-400 font-bold uppercase italic">
                                                            <i className="fa-solid fa-bolt mr-1"></i> {step.aiBenefit}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Strategic Chat - Right Column (Fixed) */}
            <div className="w-[450px] border-l border-slate-800 flex-shrink-0 bg-[#0f172a] hidden lg:block">
                <StrategicChat isFixed />
            </div>

            {/* Modals */}
            <AuditModal 
                isOpen={auditModal.open} 
                title={auditModal.title} 
                onClose={() => setAuditModal({ ...auditModal, open: false })} 
            />
            <OpportunityModal 
                isOpen={oppModal.open} 
                opportunity={oppModal.opportunity} 
                onClose={() => setOppModal({ ...oppModal, open: false })} 
            />
        </div>
    );
};

const KpiCard: React.FC<{ label: string; value: any; border: string; suffix?: string; onClick?: () => void }> = ({ label, value, border, suffix, onClick }) => (
    <div className={`glass-card p-6 border-b-4 ${border} ${onClick ? 'cursor-pointer hover:bg-white/[0.02]' : ''}`} onClick={onClick}>
        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">{label}</p>
        <h3 className="text-2xl font-bold font-outfit text-white">{value}{suffix && <span className="text-sm text-slate-500 ml-0.5">{suffix}</span>}</h3>
    </div>
);
