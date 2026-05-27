import React, { useState, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

interface AuditModalProps {
    isOpen: boolean;
    title: string;
    onClose: () => void;
}

export const AuditModal: React.FC<AuditModalProps> = ({ isOpen, title, onClose }) => {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [data, setData] = useState<{ items: any[], total: number, pages: number }>({ items: [], total: 0, pages: 0 });
    const [loading, setLoading] = useState(false);
    const [viewMessages, setViewMessages] = useState<{ open: boolean, data: any[] }>({ open: false, data: [] });
    const [viewSummary, setViewSummary] = useState<{ open: boolean; loading: boolean; data: any }>({ open: false, loading: false, data: null });
    const [reprocessing, setReprocessing] = useState(false);
    const [deleteCountdown, setDeleteCountdown] = useState<{ open: boolean; participantId: string; time: number; participantName: string } | null>(null);
    const [resendingId, setResendingId] = useState<string | null>(null);
    const navigate = useNavigate();

    const handleViewSummary = async (participantId: string) => {
        try {
            setViewSummary({ open: true, loading: true, data: null });
            const summaryData = await aiAssessmentApi.getSummary(participantId);
            setViewSummary({ open: true, loading: false, data: summaryData });
        } catch (error) {
            console.error('Erro ao carregar resumo', error);
            setViewSummary({ open: true, loading: false, data: null });
        }
    };

    const handleReprocess = async (participantId: string) => {
        try {
            setReprocessing(true);
            await aiAssessmentApi.reprocessInterview(participantId);
            const summaryData = await aiAssessmentApi.getSummary(participantId);
            setViewSummary({ open: true, loading: false, data: summaryData });
            await loadAuditData();
        } catch (error) {
            console.error('Erro ao reprocessar entrevista', error);
        } finally {
            setReprocessing(false);
        }
    };

    const handleResendInvite = async (participantId: string) => {
        try {
            setResendingId(participantId);
            await aiAssessmentApi.resendInvite(participantId);
            toast.success('Convite reenviado com sucesso!');
        } catch (error) {
            toast.error('Erro ao reenviar convite.');
        } finally {
            setResendingId(null);
        }
    };

    const executeDelete = async (participantId: string) => {
        try {
            setDeleteCountdown(null);
            await aiAssessmentApi.deleteInterview(participantId);
            toast.success('Entrevista deletada com sucesso!');
            loadAuditData();
        } catch (error) {
            toast.error('Erro ao deletar entrevista.');
        }
    };

    useEffect(() => {
        let timer: any;
        if (deleteCountdown && deleteCountdown.open && deleteCountdown.time > 0) {
            timer = setTimeout(() => {
                setDeleteCountdown({ ...deleteCountdown, time: deleteCountdown.time - 1 });
            }, 1000);
        } else if (deleteCountdown && deleteCountdown.open && deleteCountdown.time === 0) {
            executeDelete(deleteCountdown.participantId);
        }
        return () => clearTimeout(timer);
    }, [deleteCountdown]);

    useEffect(() => {
        if (isOpen) {
            loadAuditData();
        }
    }, [isOpen, page, search]);

    const loadAuditData = async () => {
        try {
            setLoading(true);
            const result = await aiAssessmentApi.getAudit(search, page);
            setData(result);
        } catch (error) {
            console.error('Erro ao carregar auditoria', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewChat = async (interviewId: string) => {
        try {
            const messages = await aiAssessmentApi.getInterviewMessages(interviewId);
            setViewMessages({ open: true, data: messages || [] });
        } catch (error) {
            console.error('Erro ao carregar mensagens', error);
            setViewMessages({ open: true, data: [] });
        }
    };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 bg-[#020617]/90 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300"
            onClick={onClose}
        >
            <div 
                className="relative bg-[#0f172a] border border-slate-800 rounded-[28px] w-[95%] max-w-[800px] h-[80vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-8 pb-4 flex justify-between items-start">
                    <div>
                        <h3 className="text-2xl font-bold font-outfit text-white tracking-tight">{title}</h3>
                        <p className="text-xs text-slate-500 mt-1">Auditando base de dados semântica agregada.</p>
                    </div>
                    <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                        <i className="fa-solid fa-xmark text-2xl"></i>
                    </button>
                </div>

                {/* Search */}
                <div className="px-8 mb-6">
                    <div className="relative">
                        <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"></i>
                        <input 
                            type="text" 
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Buscar por nome ou área..." 
                            className="w-full bg-[#020617] border border-slate-800 rounded-xl py-3 px-12 text-sm text-white focus:border-indigo-500 outline-none transition-all"
                        />
                    </div>
                </div>

                {/* List */}
                <div className="flex-grow overflow-y-auto px-8 space-y-3 custom-scrollbar">
                    {loading ? (
                        <div className="flex justify-center p-12">
                            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                    ) : data.items.length === 0 ? (
                        <div className="text-center p-12 text-slate-500 italic text-sm">Nenhum registro encontrado.</div>
                    ) : (
                        data.items.map((item) => (
                            <div 
                                key={item.id} 
                                className="p-4 bg-slate-900/50 rounded-2xl border border-slate-800 flex justify-between items-center hover:border-indigo-500/50 transition-all group"
                            >
                                <div className="flex gap-4 items-center">
                                    <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-indigo-400 border border-slate-700">
                                        <i className="fa-solid fa-user-tie"></i>
                                    </div>
                                    <div>
                                        <p className="font-bold text-slate-200">{item.participantName}</p>
                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mt-0.5">
                                            {item.area} • Cargo: {item.role}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button 
                                        disabled={resendingId === item.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleResendInvite(item.id);
                                        }}
                                        className="w-9 h-9 flex items-center justify-center bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg transition-all border border-slate-700"
                                        title="Reenviar Convite"
                                    >
                                        <i className={`fa-solid ${resendingId === item.id ? 'fa-spinner fa-spin' : 'fa-paper-plane'} text-[12px]`}></i>
                                    </button>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDeleteCountdown({ open: true, participantId: item.id, time: 20, participantName: item.participantName });
                                        }}
                                        className="w-9 h-9 flex items-center justify-center bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition-all border border-rose-500/20"
                                        title="Deletar Entrevista"
                                    >
                                        <i className="fa-solid fa-trash-can text-[12px]"></i>
                                    </button>
                                    <div className="w-px h-6 bg-slate-800 mx-1"></div>
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleViewChat(item.interviewId);
                                        }}
                                        className="h-9 px-4 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all border border-slate-700 flex items-center gap-2"
                                    >
                                        <i className="fa-solid fa-message text-[11px]"></i>
                                        Chat
                                    </button>
                                    <button 
                                        disabled={!(item.status === 'completed' || item.status === 'analyzed')}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleViewSummary(item.id);
                                        }}
                                        className={`h-9 px-4 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all flex items-center gap-2 ${
                                            (item.status === 'completed' || item.status === 'analyzed')
                                            ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20"
                                            : "bg-slate-800 text-slate-500 border border-slate-700 opacity-50 cursor-not-allowed"
                                        }`}
                                    >
                                        Resumo
                                        <i className="fa-solid fa-chevron-right text-[10px]"></i>
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer / Pagination */}
                <div className="p-8 pt-6 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Página {page} de {data.pages} • {data.total} resultados</p>
                    <div className="flex gap-2">
                        <button 
                            disabled={page === 1}
                            onClick={() => setPage(p => p - 1)}
                            className="px-4 py-2 bg-slate-800 rounded-lg text-[11px] font-bold text-slate-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            <i className="fa-solid fa-chevron-left mr-2"></i>Anterior
                        </button>
                        <button 
                            disabled={page >= data.pages}
                            onClick={() => setPage(p => p + 1)}
                            className="px-4 py-2 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-lg text-[11px] font-bold hover:bg-indigo-500/30 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            Próximo<i className="fa-solid fa-chevron-right ml-2"></i>
                        </button>
                    </div>
                </div>

                {/* Full Chat Modal Overlay */}
                {viewMessages.open && (
                    <div className="absolute inset-0 bg-[#0f172a] z-[110] flex flex-col animate-in slide-in-from-bottom duration-500">
                        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur-md">
                            <div>
                                <h3 className="text-xl font-bold font-outfit text-white tracking-tighter uppercase">Transcrição da Entrevista</h3>
                                <p className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest mt-1">Dados brutos recuperados via auditoria semântica</p>
                            </div>
                            <button 
                                onClick={() => setViewMessages({ open: false, data: [] })}
                                className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all"
                            >
                                <i className="fa-solid fa-chevron-down"></i>
                            </button>
                        </div>
                        <div className="flex-grow overflow-y-auto p-8 space-y-6 custom-scrollbar bg-slate-900/20">
                            {viewMessages.data.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-500 py-12">
                                    <i className="fa-solid fa-comments text-4xl mb-3 text-slate-600 animate-pulse"></i>
                                    <p className="text-sm font-medium">Nenhuma mensagem registrada nesta entrevista.</p>
                                    <p className="text-xs text-slate-600 mt-1">O participante pode não ter iniciado a conversa ou o histórico não está disponível.</p>
                                </div>
                            ) : (
                                viewMessages.data.map((msg, mIdx) => {
                                    let displayContent = msg.content;
                                    if (msg.role === 'ai') {
                                        try {
                                            const parsed = JSON.parse(msg.content);
                                            displayContent = parsed.message || msg.content;
                                        } catch (e) {
                                            displayContent = msg.content;
                                        }
                                    }

                                    return (
                                        <div key={mIdx} className={`flex gap-4 ${msg.role === 'ai' ? '' : 'flex-row-reverse'}`}>
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${msg.role === 'ai' ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-white'}`}>
                                                {msg.role === 'ai' ? 'IA' : 'USER'}
                                            </div>
                                            <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${msg.role === 'ai' ? 'bg-slate-800/80 text-slate-300 border border-slate-700 rounded-tl-none shadow-sm' : 'bg-indigo-600/90 text-white shadow-lg shadow-indigo-600/10 rounded-tr-none'}`}>
                                                {displayContent}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* Full Summary Modal Overlay */}
                {viewSummary.open && (
                    <div className="absolute inset-0 bg-[#0f172a] z-[120] flex flex-col animate-in slide-in-from-bottom duration-500">
                        {/* Header */}
                        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur-md">
                            <div>
                                <h3 className="text-xl font-bold font-outfit text-white tracking-tighter uppercase">Diagnóstico AI Assessment</h3>
                                <p className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest mt-1">
                                    {viewSummary.loading ? 'Carregando diagnóstico consolidado...' : `Consolidado Estruturado: ${viewSummary.data?.interview?.interviewee_name || ''} (${viewSummary.data?.interview?.department || ''})`}
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                {!viewSummary.loading && viewSummary.data?.interview && (
                                    <>
                                        <button
                                            disabled={reprocessing}
                                            onClick={() => handleReprocess(viewSummary.data.interview.participant_id)}
                                            className={`px-3 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 font-bold rounded-xl transition-all border border-emerald-500/30 text-[9px] uppercase tracking-wider flex items-center gap-1.5 ${
                                                reprocessing ? 'opacity-50 cursor-not-allowed' : ''
                                            }`}
                                        >
                                            <i className={`fa-solid ${reprocessing ? 'fa-rotate animate-spin' : 'fa-rotate'} text-[10px]`}></i>
                                            {reprocessing ? 'Reprocessando...' : 'Reprocessar'}
                                        </button>
                                        <button
                                            disabled={reprocessing}
                                            onClick={() => navigate(`/assessment/summary/${viewSummary.data.interview.participant_id}`)}
                                            className={`px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 font-bold rounded-xl transition-all border border-indigo-500/30 text-[9px] uppercase tracking-wider flex items-center gap-1.5 ${
                                                reprocessing ? 'opacity-50 cursor-not-allowed' : ''
                                            }`}
                                        >
                                            <i className="fa-solid fa-up-right-from-square text-[10px]"></i> Tela Cheia
                                        </button>
                                    </>
                                )}
                                <button 
                                    disabled={reprocessing}
                                    onClick={() => !reprocessing && setViewSummary({ open: false, loading: false, data: null })}
                                    className={`w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-all border border-slate-700 ${
                                        reprocessing ? 'opacity-50 cursor-not-allowed' : ''
                                    }`}
                                >
                                    <i className="fa-solid fa-chevron-down"></i>
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        {viewSummary.loading || reprocessing ? (
                            <div className="flex-grow flex flex-col items-center justify-center text-slate-400 py-12 bg-slate-900/20">
                                <div className="relative mb-6">
                                    <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse"></div>
                                    <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin relative z-10 flex items-center justify-center">
                                        <i className="fa-solid fa-brain text-indigo-400 text-xl animate-pulse"></i>
                                    </div>
                                </div>
                                <p className="font-semibold text-white animate-pulse text-base tracking-wide font-outfit">
                                    {reprocessing ? 'Processando Modelos Neurais da IA...' : 'Sincronizando modelos neurais...'}
                                </p>
                                <p className="text-xs text-slate-500 mt-2 max-w-[320px] text-center leading-relaxed">
                                    {reprocessing 
                                        ? 'Limpando dados históricos de dores, fricções e oportunidades, re-analisando a transcrição e gerando novos insights estratégicos em tempo real.'
                                        : 'Consolidando dados semânticos e índices de produtividade.'}
                                </p>
                            </div>
                        ) : !viewSummary.data || !viewSummary.data.interview ? (
                            <div className="flex-grow flex flex-col items-center justify-center text-slate-500 py-12 bg-slate-900/20">
                                <i className="fa-solid fa-triangle-exclamation text-4xl text-amber-500 mb-2"></i>
                                <p className="text-sm font-semibold">Resumo não encontrado.</p>
                            </div>
                        ) : (
                            <div className="flex-grow overflow-y-auto p-6 md:p-8 space-y-6 custom-scrollbar bg-slate-900/20">
                                <div className="grid grid-cols-12 gap-6 pb-8">
                                    {/* Resumo Executivo */}
                                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 col-span-12 lg:col-span-8 relative overflow-hidden group">
                                        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-indigo-500 to-transparent"></div>
                                        <div className="flex justify-between items-start mb-4">
                                            <h4 className="font-outfit font-bold text-white text-lg">Resumo Executivo</h4>
                                            <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                                viewSummary.data.interview.overload_index >= 7 
                                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' 
                                                : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                                            }`}>
                                                Impacto {viewSummary.data.interview.overload_index >= 7 ? 'Crítico' : 'Moderado'}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-300 leading-relaxed font-medium">
                                            {viewSummary.data.interview.executive_summary || "Análise semântica pendente."}
                                        </p>

                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                                            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-center">
                                                <span className="block text-2xl font-bold font-outfit text-indigo-400">{viewSummary.data.interview.overload_index}/10</span>
                                                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block mt-1">Sobrecarga</span>
                                            </div>
                                            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-center">
                                                <span className="block text-2xl font-bold font-outfit text-indigo-400">{viewSummary.data.interview.rework_index}/10</span>
                                                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block mt-1">Retrabalho</span>
                                            </div>
                                            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-center">
                                                <span className="block text-2xl font-bold font-outfit text-indigo-400">{viewSummary.data.interview.dependency_index}/10</span>
                                                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block mt-1">Dependência</span>
                                            </div>
                                            <div className="p-3 bg-slate-950/60 border border-slate-800/80 rounded-xl text-center">
                                                <span className="block text-2xl font-bold font-outfit text-indigo-400">{viewSummary.data.interview.ai_maturity_index}/10</span>
                                                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block mt-1">Maturidade IA</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Maturidade IA */}
                                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 col-span-12 lg:col-span-4 relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-emerald-500 to-transparent"></div>
                                        <h4 className="font-outfit font-bold text-white text-lg mb-1">Maturidade em IA</h4>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-tight mb-4">Índice baseado em 5 pilares</p>

                                        <div className="space-y-4">
                                            {[
                                                { label: 'Uso de IA Atual', value: viewSummary.data.maturity?.current_ai_usage || 0 },
                                                { label: 'Dados Estruturados', value: viewSummary.data.maturity?.structured_data || 0 },
                                                { label: 'Integração', value: viewSummary.data.maturity?.systems_integration || 0 },
                                                { label: 'Padronização', value: viewSummary.data.maturity?.process_standardization || 0 },
                                                { label: 'Abertura Cultural', value: viewSummary.data.maturity?.cultural_openness || 0 },
                                            ].map((m, idx) => (
                                                <div key={idx} className="w-full">
                                                    <div className="flex justify-between text-[11px] font-bold mb-1.5">
                                                        <span className="text-slate-300 uppercase tracking-tighter">{m.label}</span>
                                                        <span className="text-indigo-400">{m.value * 10}%</span>
                                                    </div>
                                                    <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-1000 ease-out"
                                                            style={{ width: `${m.value * 10}%` }}
                                                        ></div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Oportunidades de IA Priorizadas */}
                                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 col-span-12 relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-amber-500 to-transparent"></div>
                                        <h4 className="font-outfit font-bold text-white text-lg mb-1">Oportunidades de IA Priorizadas</h4>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-tight mb-4">Sugestões baseadas no diagnóstico de áudio</p>

                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="border-b border-slate-800 text-left">
                                                        <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Projeto Sugerido</th>
                                                        <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tipo de Solução</th>
                                                        <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Prioridade</th>
                                                        <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">Impacto</th>
                                                        <th className="py-2 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider">ROI Est.</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-800/40 text-xs">
                                                    {viewSummary.data.opportunities?.map((opt: any, idx: number) => (
                                                        <tr key={idx} className="hover:bg-slate-800/20 transition-colors">
                                                            <td className="py-3 px-3 font-semibold text-slate-200">{opt.title}</td>
                                                            <td className="py-3 px-3 text-slate-400">{opt.ai_type?.replace('_', ' ')}</td>
                                                            <td className="py-3 px-3">
                                                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase border ${
                                                                    opt.priority === 'alta' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                                                                    opt.priority === 'media' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                                                    'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                                                                }`}>
                                                                    {opt.priority}
                                                                </span>
                                                            </td>
                                                            <td className="py-3 px-3 font-bold text-white">{opt.estimated_impact}/5</td>
                                                            <td className="py-3 px-3 text-indigo-400 font-bold">{(opt.viability * 1.5).toFixed(1)}x</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Dores Operacionais */}
                                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 col-span-12 md:col-span-6 relative overflow-hidden">
                                        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-red-500 to-transparent"></div>
                                        <h4 className="font-outfit font-bold text-white text-lg mb-4">Principais Dores Operacionais</h4>
                                        
                                        <div className="space-y-4">
                                            {viewSummary.data.pains?.map((pain: any, idx: number) => (
                                                <div key={idx} className="flex gap-3 items-start text-xs">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-sm flex-shrink-0 border border-slate-700">
                                                        {idx % 2 === 0 ? '🚫' : '⏳'}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-200">{pain.category}</p>
                                                        <p className="text-slate-400 leading-relaxed mt-0.5">{pain.description}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {viewSummary.data.insights && viewSummary.data.insights.length > 0 && (
                                            <div className="mt-5 p-3.5 bg-indigo-500/5 border-l-4 border-indigo-500 rounded-r-xl">
                                                <p className="text-xs italic text-slate-400">"{viewSummary.data.insights[0].description}"</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Fricções Interdepartamentais */}
                                    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 col-span-12 md:col-span-6 relative overflow-hidden flex flex-col justify-between">
                                        <div>
                                            <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-purple-500 to-transparent"></div>
                                            <h4 className="font-outfit font-bold text-white text-lg mb-4">Fricções Interdepartamentais</h4>
                                            
                                            <div className="bg-slate-950/60 rounded-xl p-4 mb-4 border border-slate-800">
                                                {viewSummary.data.frictions && viewSummary.data.frictions.length > 0 ? (
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="text-center w-20">
                                                            <div className="w-10 h-10 bg-indigo-600/90 text-white rounded-lg flex items-center justify-center text-md mx-auto mb-1.5 border border-indigo-500/20">📦</div>
                                                            <p className="text-[8px] font-bold uppercase text-slate-300 truncate">{viewSummary.data.frictions[0].origin_area}</p>
                                                        </div>
                                                        
                                                        <div className="flex-grow h-[1px] border-t border-dashed border-rose-500/50 relative flex items-center justify-center">
                                                            <span className="absolute -top-3 text-[8px] text-rose-400 font-bold uppercase bg-slate-950 px-2 py-0.5 rounded border border-rose-500/20 scale-90">
                                                                Gargalo
                                                            </span>
                                                        </div>

                                                        <div className="text-center w-20">
                                                            <div className="w-10 h-10 bg-indigo-600/90 text-white rounded-lg flex items-center justify-center text-md mx-auto mb-1.5 border border-indigo-500/20">💰</div>
                                                            <p className="text-[8px] font-bold uppercase text-slate-300 truncate">{viewSummary.data.frictions[0].dependent_area}</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <p className="text-center text-slate-500 italic text-xs py-2">Nenhuma fricção crítica mapeada.</p>
                                                )}
                                            </div>
                                        </div>

                                        <p className="text-slate-300 text-xs leading-relaxed mt-2 bg-slate-950/30 p-3 rounded-lg border border-slate-800">
                                            {viewSummary.data.frictions && viewSummary.data.frictions.length > 0
                                                ? viewSummary.data.frictions[0].dependency_reason
                                                : "As dependências entre áreas parecem estar sob controle neste setor."}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Delete Countdown Modal */}
                {deleteCountdown?.open && (
                    <div className="absolute inset-0 bg-[#0f172a]/90 backdrop-blur-md z-[130] flex flex-col items-center justify-center animate-in zoom-in duration-300">
                        <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl shadow-rose-500/10">
                            <div className="w-20 h-20 mx-auto bg-rose-500/10 border border-rose-500/20 rounded-full flex items-center justify-center text-rose-500 text-3xl mb-6">
                                <i className="fa-solid fa-triangle-exclamation animate-pulse"></i>
                            </div>
                            <h3 className="text-xl font-bold font-outfit text-white mb-2">Deletar Entrevista?</h3>
                            <p className="text-sm text-slate-400 mb-6">Você está prestes a excluir permanentemente os dados de <strong className="text-white">{deleteCountdown.participantName}</strong>.</p>
                            
                            <div className="text-4xl font-bold font-outfit text-rose-500 mb-8">
                                {deleteCountdown.time}s
                            </div>

                            <div className="flex gap-3 justify-center">
                                <button 
                                    onClick={() => setDeleteCountdown(null)}
                                    className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all text-sm uppercase tracking-wide"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    onClick={() => executeDelete(deleteCountdown.participantId)}
                                    className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-rose-600/20 text-sm uppercase tracking-wide"
                                >
                                    Deletar Agora
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
