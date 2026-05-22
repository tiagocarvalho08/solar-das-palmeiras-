import React, { useState, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';
import { useNavigate } from 'react-router-dom';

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
    const navigate = useNavigate();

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
                                        onClick={() => navigate(`/assessment/summary/${item.id}`)}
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
            </div>
        </div>
    );
};
