import React, { useState, useEffect, useRef } from 'react';
import { aiAssessmentApi } from '../api/aiAssessmentApi';
import { toast } from 'react-toastify';
import type { DashboardDataDto } from '../dto/dashboard-data.dto';
import { StrategicChat } from './dashboard/StrategicChat';
import { AuditModal } from './dashboard/AuditModal';
import { OpportunityModal } from './dashboard/OpportunityModal';
import { PainsModal } from './dashboard/PainsModal';
import { OpportunitiesModal } from './dashboard/OpportunitiesModal';

/** Labels dos quadrantes da Matriz Impacto × Viabilidade */
const QUADRANT_LABELS: Record<string, { label: string; icon: string; color: string }> = {
    quick_win: { label: 'Quick Win', icon: 'fa-bolt', color: '#10b981' },
    aposta_estrategica: { label: 'Aposta Estratégica', icon: 'fa-flask', color: '#f59e0b' },
    incremental: { label: 'Incremental', icon: 'fa-layer-group', color: '#64748b' },
    baixa_prioridade: { label: 'Baixa Prioridade', icon: 'fa-ban', color: '#f43f5e' },
};

/** Formata valor monetário em formato brasileiro compacto */
function formatCurrency(value: number): string {
    if (value >= 1_000_000) return `R$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `R$${(value / 1_000).toFixed(0)}K`;
    return `R$${value.toFixed(0)}`;
}

export const AiAssessmentDashboard: React.FC = () => {
    const [data, setData] = useState<DashboardDataDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [auditModal, setAuditModal] = useState<{ open: boolean; title: string }>({ open: false, title: '' });
    const [oppModal, setOppModal] = useState<{ open: boolean; opportunity: any }>({ open: false, opportunity: null });
    const [painsModalOpen, setPainsModalOpen] = useState(false);
    const [opportunitiesModalOpen, setOpportunitiesModalOpen] = useState(false);

    // Resizable chat panel
    const [chatWidth, setChatWidth] = useState(450);
    const isResizing = useRef(false);
    const startX = useRef(0);
    const startWidth = useRef(450);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isResizing.current) return;
            const delta = startX.current - e.clientX;
            const newWidth = Math.min(900, Math.max(280, startWidth.current + delta));
            setChatWidth(newWidth);
        };
        const handleMouseUp = () => {
            if (isResizing.current) {
                isResizing.current = false;
                document.body.style.cursor = '';
                document.body.style.userSelect = '';
            }
        };
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, []);

    const handleResizeStart = (e: React.MouseEvent) => {
        isResizing.current = true;
        startX.current = e.clientX;
        startWidth.current = chatWidth;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
        e.preventDefault();
    };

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

    // Agrupar oportunidades pelas coordenadas para calcular o jitter determinístico radial
    const coordinatesCount: Record<string, number> = {};
    const matrixWithJitter = matrix.map((opt) => {
        const impact = opt.potentialReturn || 1;
        const complexity = opt.complexity || 3;
        const key = `${impact}-${complexity}`;
        
        if (coordinatesCount[key] === undefined) {
            coordinatesCount[key] = 0;
        } else {
            coordinatesCount[key]++;
        }
        
        const index = coordinatesCount[key];
        
        let dx = 0;
        let dy = 0;
        if (index > 0) {
            const step = 4; // Deslocamento de 4% por colisão
            const angle = (index * 72 * Math.PI) / 180; // Padrão de estrela (72 graus por passo)
            dx = Math.cos(angle) * step;
            dy = Math.sin(angle) * step;
        }

        // Mapeia de 1-5 para uma área segura de 8% a 92% (evitando que bolinhas batam na borda)
        const viabilityScore = 6 - complexity;
        const baseLeft = 8 + ((viabilityScore - 1) / 4) * 84;
        const baseBottom = 8 + ((impact - 1) / 4) * 84;

        return {
            ...opt,
            left: Math.max(5, Math.min(95, baseLeft + dx)),
            bottom: Math.max(5, Math.min(95, baseBottom + dy))
        };
    });

    // Calcular score ponderado global de maturidade
    const weightedScore = maturity.reduce((acc, dim) => acc + (dim.score * dim.weight), 0);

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
                .q-label { position: absolute; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.5; padding: 8px; }
                .dot { position: absolute; width: 16px; height: 16px; border-radius: 50%; border: 3px solid #fff; cursor: pointer; transition: all 0.2s; z-index: 10; }
                .dot:hover { transform: scale(1.5); box-shadow: 0 0 20px rgba(255,255,255,0.5); }
                .text-gradient { background: linear-gradient(135deg, #fff 0%, #94a3b8 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
                .weight-tag { font-size: 9px; color: #6366f1; font-weight: 600; background: rgba(99,102,241,0.1); padding: 2px 6px; border-radius: 4px; }
            `}</style>

            {/* Dashboard Content - Left Column */}
            <div className="flex-grow overflow-y-auto custom-scrollbar relative">
                <div className="max-w-[1400px] mx-auto p-6 lg:p-10 space-y-10">
                    {/* Header */}
                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 animate-slide-up">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-full border border-indigo-500/20 uppercase tracking-widest">Executive View</span>
                                <span className={`px-3 py-1 text-[10px] font-bold rounded-full border uppercase tracking-widest ${
                                    kpis.maturityStage === 'Transformational' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                                    kpis.maturityStage === 'Systemic' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                                    kpis.maturityStage === 'Operational' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                    'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                }`}>
                                    <i className="fa-solid fa-signal mr-1.5"></i>
                                    {kpis.maturityStage} (Gartner)
                                </span>
                            </div>
                            <h1 className="text-4xl lg:text-5xl font-bold font-outfit text-white tracking-tight">AI Assessment Dashboard</h1>
                            <p className="text-slate-400 mt-2 max-w-2xl">Visão estratégica consolidada baseada em frameworks McKinsey, Gartner e Deloitte.</p>
                        </div>
                    </header>

                    {/* KPIs */}
                    {(() => {
                        const activeKpis = [
                            data.showKpiInterviews !== false && <KpiCard key="interviews" label="Entrevistas" value={`${kpis.totalCompletedInterviews}/${kpis.totalStartedInterviews}`} border="border-indigo-500" onClick={() => setAuditModal({ open: true, title: 'Entrevistas Realizadas' })} />,
                            data.showKpiAreas !== false && <KpiCard key="areas" label="Áreas" value={kpis.totalAreas} border="border-slate-600" />,
                            data.showKpiPains !== false && <KpiCard key="pains" label="Dores" value={kpis.totalPains} border="border-rose-500" onClick={() => setPainsModalOpen(true)} />,
                            data.showKpiOpportunities !== false && <KpiCard key="opportunities" label="Oportunidades" value={kpis.totalOpportunities} border="border-emerald-500" onClick={() => setOpportunitiesModalOpen(true)} />,
                            data.showKpiQuickWins !== false && <KpiCard key="quickwins" label="Quick Wins" value={kpis.quickWins} border="border-amber-500" />,
                            data.showKpiRoi !== false && <KpiCard key="roi" label="ROI Estimado" value={formatCurrency(kpis.estimatedTotalROI)} border="border-purple-500" suffix="/ano" />,
                            data.showKpiHoursSaved !== false && <KpiCard key="hourssaved" label="Horas Salvas" value={kpis.estimatedHoursSaved} border="border-cyan-500" suffix="h/mês" />
                        ].filter(Boolean);
                        
                        if (activeKpis.length === 0) return null;

                        const colMaps: Record<number, string> = {
                            1: 'lg:grid-cols-1',
                            2: 'lg:grid-cols-2',
                            3: 'lg:grid-cols-3',
                            4: 'lg:grid-cols-4',
                            5: 'lg:grid-cols-5',
                            6: 'lg:grid-cols-6',
                            7: 'lg:grid-cols-7',
                        };
                        const colsClass = colMaps[activeKpis.length] || 'lg:grid-cols-7';

                        return (
                            <div className={`grid grid-cols-2 md:grid-cols-4 ${colsClass} gap-4 animate-slide-up`} style={{ animationDelay: '0.1s' }}>
                                {activeKpis}
                            </div>
                        );
                    })()}

                    <div className="grid grid-cols-12 gap-8">
                        {/* Matrix with Quadrant Labels */}
                        <div className={`glass-card col-span-12 ${data.showMaturity ? 'lg:col-span-8' : 'lg:col-span-12'} p-8 animate-slide-up`} style={{ animationDelay: '0.2s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-6 text-white">Matriz de Priorização (Impacto × Viabilidade)</h3>
                            <div className="relative h-[400px] w-full bg-slate-900/40 rounded-2xl border border-slate-800 overflow-hidden">
                                <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
                                    {/* Apostas Estratégicas (Top-Left): Alto impacto, Alta complexidade */}
                                    <div className="quadrant border-r border-b">
                                        <span className="q-label" style={{ bottom: 8, right: 8, color: '#f59e0b' }}>
                                            <i className="fa-solid fa-flask mr-1"></i> Apostas Estratégicas
                                        </span>
                                    </div>
                                    {/* Quick Wins (Top-Right): Alto impacto, Baixa complexidade */}
                                    <div className="quadrant border-b bg-emerald-500/[0.02]">
                                        <span className="q-label" style={{ bottom: 8, left: 8, color: '#10b981' }}>
                                            <i className="fa-solid fa-bolt mr-1"></i> Quick Wins
                                        </span>
                                    </div>
                                    {/* Baixa Prioridade (Bottom-Left): Baixo impacto, Alta complexidade */}
                                    <div className="quadrant border-r bg-rose-500/[0.02]">
                                        <span className="q-label" style={{ top: 8, right: 8, color: '#64748b' }}>
                                            <i className="fa-solid fa-ban mr-1"></i> Baixa Prioridade
                                        </span>
                                    </div>
                                    {/* Incrementais (Bottom-Right): Baixo impacto, Baixa complexidade */}
                                    <div className="quadrant">
                                        <span className="q-label" style={{ top: 8, left: 8, color: '#94a3b8' }}>
                                            <i className="fa-solid fa-layer-group mr-1"></i> Incrementais
                                        </span>
                                    </div>
                                </div>
                                {matrixWithJitter.map((opt) => {
                                    const ql = QUADRANT_LABELS[opt.quadrant] || QUADRANT_LABELS.incremental;
                                    return (
                                        <div 
                                            key={opt.id}
                                            className="dot"
                                            style={{ 
                                                background: ql.color,
                                                boxShadow: opt.quadrant === 'quick_win' ? `0 0 15px ${ql.color}80` : undefined,
                                                bottom: `${opt.bottom}%`, 
                                                left: `${opt.left}%`
                                            }}
                                            title={`${opt.title} (${ql.label})`}
                                            onClick={() => setOppModal({ open: true, opportunity: opt })}
                                        />
                                    );
                                })}
                                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[9px] font-bold text-slate-600 uppercase tracking-widest">Viabilidade →</div>
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 -rotate-90 text-[9px] font-bold text-slate-600 uppercase tracking-widest">← Impacto</div>
                            </div>
                        </div>

                        {/* Maturity — 7 Dimensions with Weights */}
                        {data.showMaturity && (
                            <div className="glass-card col-span-12 lg:col-span-4 p-8 animate-slide-up" style={{ animationDelay: '0.3s' }}>
                                <div className="flex justify-between items-center mb-1">
                                    <h3 className="text-xl font-bold font-outfit text-white">Maturidade em IA</h3>
                                </div>
                                <p className="text-[10px] text-slate-500 mb-6">Modelo integrado 7 dimensões • Scoring ponderado</p>
                                <div className="space-y-5">
                                    {maturity.map((dim, idx) => {
                                        const barColor = dim.score >= 60 ? '#6366f1' : dim.score >= 30 ? '#f59e0b' : '#f43f5e';
                                        return (
                                            <div key={idx}>
                                                <div className="flex justify-between items-center text-[10px] font-bold mb-2 uppercase tracking-widest">
                                                    <span className="text-white">{dim.dimension || 'Dimensão Indefinida'}</span>
                                                    <div className="flex gap-1.5 items-center">
                                                        <span className="weight-tag">{Math.round(dim.weight * 100)}%</span>
                                                        <span className="text-white">{dim.score}%</span>
                                                    </div>
                                                </div>
                                                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                                                    <div 
                                                        className="h-full rounded-full transition-all duration-1000" 
                                                        style={{ width: `${dim.score}%`, backgroundColor: barColor, transitionDelay: `${idx * 0.1}s` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                {/* Weighted Score */}
                                <div className="mt-6 p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl text-center">
                                    <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest block mb-1">Score Ponderado Global</span>
                                    <span className="text-3xl font-bold font-outfit text-white">{Math.round(weightedScore)}<span className="text-sm text-slate-500 ml-0.5">%</span></span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                        {/* Friction */}
                        <div className="glass-card col-span-12 p-8 animate-slide-up" style={{ animationDelay: '0.4s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-6 text-white">Mapa de Fricção (Gargalos)</h3>
                            <div className="space-y-4 custom-scrollbar overflow-y-auto max-h-[350px] pr-2">
                                {friction.map((f, idx) => (
                                    <div key={idx} className="p-5 bg-slate-900 border border-slate-800 rounded-xl shadow-sm hover:border-slate-700 transition-colors">
                                        <div className="flex justify-between items-center mb-4 text-xs font-bold uppercase tracking-widest">
                                            <span className="text-slate-200 flex items-center gap-2">
                                                <i className="fa-solid fa-arrow-right-arrow-left text-slate-500"></i>
                                                {f.sourceArea} <span className="text-slate-500">➔</span> {f.targetArea}
                                            </span>
                                            <span className={`px-2 py-1 rounded-md ${f.level === 'CRITICAL' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'}`}>
                                                {f.level}
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mb-4">
                                            <div className={`h-full rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] ${f.level === 'CRITICAL' ? 'bg-rose-500 shadow-rose-500/50' : 'bg-amber-500 shadow-amber-500/50'}`} style={{ width: `${f.intensity * 10}%` }} />
                                        </div>
                                        {f.description && (
                                            <div className="mt-2 text-sm leading-relaxed text-slate-300 bg-slate-800/40 p-4 rounded-lg border-l-4 border-slate-700">
                                                {f.description}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Journeys */}
                        {data.showJourneys !== false && (
                        <div className="glass-card col-span-12 p-8 animate-slide-up" style={{ animationDelay: '0.5s' }}>
                            <h3 className="text-xl font-bold font-outfit mb-8 text-white">Jornadas Operacionais</h3>
                            <div className="space-y-12">
                                {journeys.slice(0, 1).map((j, idx) => (
                                    <div key={idx}>
                                        <h4 className="text-indigo-400 text-xs font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                                            <i className="fa-solid fa-route"></i> {j.processName}
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                            {j.steps.map((step, sIdx) => (
                                                <div key={sIdx} className={`relative pl-6 border-l-2 pb-5 ${step.hasAiPotential ? 'border-indigo-500' : 'border-slate-800'}`}>
                                                    <div className={`absolute left-[-7px] top-0 w-3 h-3 rounded-full ${step.hasAiPotential ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'bg-slate-800'}`}></div>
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
                        )}
                    </div>
                </div>
            </div>

            {/* Strategic Chat - Right Column (Resizable) */}
            <div 
                className="hidden lg:flex flex-shrink-0 relative"
                style={{ width: chatWidth }}
            >
                {/* Resize Handle */}
                <div 
                    onMouseDown={handleResizeStart}
                    className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize z-10 group flex items-center justify-center hover:bg-indigo-500/20 transition-colors"
                    title="Arraste para redimensionar"
                >
                    <div className="w-[3px] h-10 bg-slate-700 rounded-full group-hover:bg-indigo-500 transition-colors" />
                </div>
                <div className="flex-1 border-l border-slate-800 bg-[#0f172a]">
                    <StrategicChat isFixed />
                </div>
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
                showFinancialNumbers={data.showFinancialNumbers !== false}
            />
            <PainsModal 
                isOpen={painsModalOpen} 
                title="Dores & Gargalos Mapeados" 
                onClose={() => setPainsModalOpen(false)} 
                showFinancialNumbers={data.showFinancialNumbers !== false}
            />
            <OpportunitiesModal 
                isOpen={opportunitiesModalOpen} 
                title="Oportunidades de IA Mapeadas" 
                onClose={() => setOpportunitiesModalOpen(false)} 
                showFinancialNumbers={data.showFinancialNumbers !== false}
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
