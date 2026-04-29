import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Workflow } from '../types';
import { Clock, CheckCircle2, PlayCircle, XCircle, Trash2, RotateCcw } from 'lucide-react';
import { clsx } from 'clsx';

interface SidebarHistoryProps {
    history: Workflow[];
    onSelectWorkflow: (wf: Workflow) => void;
    activeId?: string;
    showDeleted?: boolean;
    onToggleDeleted?: () => void;
    onDeleteWorkflow?: (id: string) => void;
    onRestoreWorkflow?: (id: string) => void;
}

const SidebarHistory: React.FC<SidebarHistoryProps> = ({ 
    history, 
    onSelectWorkflow, 
    activeId, 
    showDeleted, 
    onToggleDeleted,
    onDeleteWorkflow,
    onRestoreWorkflow
}) => {
    const { t } = useTranslation(['dumont', 'common']);
    
    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'RUNNING': return <PlayCircle size={14} className="text-amber-400" />;
            case 'SUSPENDED': return <Clock size={14} className="text-white/40" />;
            case 'COMPLETED': return <CheckCircle2 size={14} className="text-emerald-400" />;
            case 'CANCELLED': return <XCircle size={14} className="text-rose-400" />;
            default: return <Clock size={14} className="text-gray-400" />;
        }
    };

    return (
        <div className="flex flex-col gap-2 p-4">
            <div className="px-2 mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    {showDeleted ? 'Lixeira' : t('dumont:history')}
                </span>
                <div className="flex items-center gap-2">
                    <button 
                        onClick={onToggleDeleted}
                        className={clsx(
                            "p-1.5 rounded-lg transition-all border",
                            showDeleted 
                                ? "bg-amber-500/10 border-amber-500/30 text-amber-400" 
                                : "hover:bg-white/5 border-white/10 text-white/30"
                        )}
                        title={showDeleted ? 'Voltar para Ativos' : 'Ver Lixeira'}
                    >
                        <Trash2 size={12} />
                    </button>
                    <span className="text-[10px] py-0.5 px-2 rounded-full bg-white/5 text-white/40 border border-white/5">
                        {history.length}
                    </span>
                </div>
            </div>

            {history.length === 0 && (
                <div className="p-8 text-center text-[10px] text-white/10 uppercase tracking-widest font-bold">
                    {showDeleted ? 'Lixeira vazia' : 'Nenhum atendimento encontrado'}
                </div>
            )}

            {history.map((wf) => (
                <div key={wf.id} className="group relative">
                    <button
                        onClick={() => onSelectWorkflow(wf)}
                        className={clsx(
                            "w-full flex flex-col gap-2 p-4 rounded-xl transition-all duration-300 text-left border overflow-hidden",
                            activeId === wf.id 
                                ? "bg-indigo-600/10 border-indigo-500/30 shadow-lg shadow-indigo-500/5" 
                                : "bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10"
                        )}
                    >
                        {/* Active Indicator */}
                        {activeId === wf.id && (
                            <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-indigo-500 rounded-r-full" />
                        )}

                        <span className={clsx(
                            "text-sm font-medium line-clamp-1 transition-colors pr-6",
                            activeId === wf.id ? "text-white" : "text-gray-400 group-hover:text-gray-200"
                        )}>
                            {wf.title}
                        </span>

                        <div className="flex items-center justify-between mt-1">
                            <div className="flex items-center gap-1.5">
                                {getStatusIcon(wf.status)}
                                <span className={clsx(
                                    "text-[10px] font-semibold uppercase tracking-wider",
                                    (wf.status === 'RUNNING' || wf.step_executions?.some(e => e.status === 'RUNNING')) && "text-amber-400/80",
                                    wf.step_executions?.some(e => e.status === 'SUSPENDED') && "text-white/40",
                                    wf.status === 'COMPLETED' && "text-emerald-400/80",
                                    wf.status === 'CANCELLED' && "text-rose-400/80",
                                    !['RUNNING', 'COMPLETED', 'CANCELLED'].includes(wf.status) && !wf.step_executions?.some(e => e.status === 'SUSPENDED') && "text-gray-500"
                                )}>
                                    {wf.step_executions?.some(e => e.status === 'SUSPENDED') ? 'Aguardando' : t(`dumont:status_${wf.status.toLowerCase()}`)}
                                </span>
                            </div>
                            
                            <span className="text-[9px] text-gray-600 font-medium">
                                {wf.created_at ? new Date(wf.created_at).toLocaleDateString() : 'Recent'}
                            </span>
                        </div>
                    </button>

                    {/* Botões de Ação na Lateral */}
                    <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {showDeleted ? (
                            <button 
                                onClick={(e) => { e.stopPropagation(); onRestoreWorkflow?.(wf.id); }}
                                className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 transition-all"
                                title="Recuperar"
                            >
                                <RotateCcw size={12} />
                            </button>
                        ) : (
                            <button 
                                onClick={(e) => { e.stopPropagation(); onDeleteWorkflow?.(wf.id); }}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 transition-all"
                                title="Excluir"
                            >
                                <Trash2 size={12} />
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default SidebarHistory;
