import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import SidebarHistory from '../components/SidebarHistory';
import DumontChat from '../components/DumontChat';
import DeliverablePreview from '../components/DeliverablePreview';
import type { Workflow, DumontAccount } from '../types';
import { Dialog, Transition } from '@headlessui/react';
import { Bot, ChevronLeft, LayoutPanelLeft, Sparkles, MessageSquare, Plus, X, CheckCircle2, RefreshCw, Circle, StopCircle } from 'lucide-react';
import { DumontService } from '../services/DumontService';
import { DumontAccountService } from '../services/DumontAccountService';

const DumontPage: React.FC = () => {
    const { t } = useTranslation(['dumont', 'common']);
    const [searchParams] = useSearchParams();
    const accountId = searchParams.get('accountId') || '';
    const [history, setHistory] = useState<Workflow[]>([]);
    const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
    const [previewContent, setPreviewContent] = useState<{ type: 'md' | 'html', content: string } | null>(null);
    const [showDeleted, setShowDeleted] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newDemandaTitle, setNewDemandaTitle] = useState('');
    const [creating, setCreating] = useState(false);
    const [stepDefinitions, setStepDefinitions] = useState<any[]>([]);
    const [account, setAccount] = useState<DumontAccount | null>(null);

    const loadSteps = useCallback(async () => {
        try {
            const data = await DumontService.getAdminSteps();
            // O backend já retorna os steps ordenados pelo campo 'order'. Filtramos apenas os ativos.
            setStepDefinitions(data.filter((s: any) => s.is_active));
        } catch (error) {
            console.error('Failed to load step definitions', error);
        }
    }, []);

    const loadHistory = useCallback(async (isDeleted = false) => {
        try {
            setLoading(true);
            const data = await DumontService.getHistory(isDeleted, accountId);
            setHistory(data);
        } catch (error) {
            console.error('Failed to load history', error);
        } finally {
            setLoading(false);
        }
    }, [accountId]);

    const loadAccount = useCallback(async () => {
        if (!accountId) return;
        try {
            const data = await DumontAccountService.findOne(accountId);
            setAccount(data);
        } catch (error) {
            console.error('Failed to load account', error);
        }
    }, [accountId]);

    useEffect(() => {
        loadHistory(showDeleted);
        loadSteps();
        loadAccount();
    }, [loadHistory, loadSteps, loadAccount, showDeleted]);

    useEffect(() => {
        if (accountId) {
            localStorage.setItem('dumont_last_account_id', accountId);
        }
    }, [accountId]);

    // Atualizar preview quando o workflow selecionado muda
    useEffect(() => {
        if (selectedWorkflow && selectedWorkflow.status === 'COMPLETED') {
            const hasMd = selectedWorkflow.messages.find(m => m.metadata?.type === 'md');
            if (hasMd) {
                setPreviewContent({ type: 'md', content: hasMd.content });
            }
        } else {
            setPreviewContent(null);
        }
    }, [selectedWorkflow]);

    const handleCreateDemanda = async () => {
        if (!newDemandaTitle.trim() || creating) return;
        try {
            setCreating(true);
            const created = await DumontService.startWorkflow(newDemandaTitle, accountId);
            const fullWf = await DumontService.getWorkflow(created.id);
            setSelectedWorkflow(fullWf);
            setIsModalOpen(false);
            setNewDemandaTitle('');
            setShowDeleted(false);
            loadHistory(false);
        } catch (error) {
            alert('Erro ao criar demanda');
        } finally {
            setCreating(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Deseja realmente excluir este atendimento?')) return;
        try {
            await DumontService.deleteWorkflow(id);
            if (selectedWorkflow?.id === id) setSelectedWorkflow(null);
            loadHistory(showDeleted);
        } catch {
            alert('Erro ao excluir');
        }
    };

    const handleRestore = async (id: string) => {
        try {
            await DumontService.restoreWorkflow(id);
            loadHistory(showDeleted);
        } catch {
            alert('Erro ao restaurar');
        }
    };

    return (
        <div className="flex h-screen w-full overflow-hidden bg-[#0a0a0c] text-[#e1e1e6] font-sans">
            {/* Sidebar Lateral - Estilo Glass */}
            <aside className="w-80 border-r border-white/5 bg-black/20 backdrop-blur-xl flex flex-col z-20">
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/20">
                            <Bot size={24} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                                Dumont
                            </h1>
                            <p className="text-[10px] uppercase tracking-[0.2em] text-indigo-400 font-semibold">
                                AI Orchestrator
                            </p>
                            {account && (
                                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 shadow-[0_0_12px_rgba(99,102,241,0.08)]">
                                    <span className="w-1 h-1 rounded-full bg-indigo-400 animate-pulse" />
                                    <span className="text-[9px] font-bold tracking-wider uppercase text-indigo-300">
                                        {account.name}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="p-4">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        disabled={creating}
                        className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm font-bold shadow-lg shadow-indigo-600/20"
                    >
                        <Plus size={18} />
                        Nova Demanda
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loading ? (
                        <div className="p-8 text-center text-xs text-white/20 animate-pulse">
                            Carregando histórico...
                        </div>
                    ) : (
                        <SidebarHistory
                            history={history}
                            showDeleted={showDeleted}
                            onToggleDeleted={() => setShowDeleted(!showDeleted)}
                            onDeleteWorkflow={handleDelete}
                            onRestoreWorkflow={handleRestore}
                            onSelectWorkflow={async (wf) => {
                                try {
                                    const fullWf = await DumontService.getWorkflow(wf.id);
                                    setSelectedWorkflow(fullWf);
                                } catch {
                                    setSelectedWorkflow(wf);
                                }
                            }}
                            activeId={selectedWorkflow?.id}
                        />
                    )}
                </div>

                {/* Stepper de Status na Sidebar */}
                {selectedWorkflow && selectedWorkflow.step_executions?.length > 0 && (
                    <div className="px-4 pb-4 border-t border-white/5">
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden backdrop-blur-md shadow-2xl mt-4">
                            <div className="bg-white/5 px-4 py-2 border-b border-white/5 flex items-center justify-between">
                                <span className={`text-[10px] font-bold uppercase tracking-widest ${selectedWorkflow.status === 'COMPLETED' ? 'text-emerald-400' :
                                        selectedWorkflow.step_executions?.some(e => e.status === 'PENDING') ? 'text-amber-400' :
                                            selectedWorkflow.step_executions?.some(e => e.status === 'SUSPENDED') ? 'text-white/60' : 'text-indigo-400'
                                    }`}>
                                    {selectedWorkflow.status === 'COMPLETED' ? 'Concluído' :
                                        selectedWorkflow.step_executions?.some(e => e.status === 'PENDING') ? 'Processando' :
                                            selectedWorkflow.step_executions?.some(e => e.status === 'SUSPENDED') ? 'Aguardando Cliente' : 'Orquestração Ativa'}
                                </span>
                                {selectedWorkflow.status === 'RUNNING' && (
                                    <div className="flex gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full animate-pulse bg-amber-500" />
                                        <div className="w-1.5 h-1.5 rounded-full animate-pulse delay-75 bg-amber-500" />
                                        <div className="w-1.5 h-1.5 rounded-full animate-pulse delay-150 bg-amber-500" />
                                    </div>
                                )}
                            </div>
                            <div className="p-4 flex flex-col gap-3">
                                {(stepDefinitions.length > 0 ? stepDefinitions : selectedWorkflow.step_executions).map((stepDef: any, idx: number) => {
                                    // Tentar encontrar uma execução para este step definition
                                    // Se estivermos usando step_executions diretamente (fallback), stepDef já é a execução
                                    const exec = stepDefinitions.length > 0
                                        ? selectedWorkflow.step_executions.find(e => e.step_id === stepDef.id)
                                        : stepDef;

                                    const title = stepDef.title || stepDef.step?.title || 'Step';
                                    const status = exec?.status || (selectedWorkflow.status === 'COMPLETED' ? 'CANCELLED' : 'BACKLOG');

                                    return (
                                        <div key={exec?.id || stepDef.id} className="flex items-center gap-3 relative">
                                            {idx > 0 && <div className="absolute left-2.5 top-[-18px] bottom-[22px] w-[1px] bg-white/10" />}
                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${status === 'COMPLETED' ? 'bg-emerald-500/20 border-emerald-500/40' :
                                                    status === 'RUNNING' ? 'bg-amber-500/20 border-amber-500/40' :
                                                        status === 'PENDING' ? 'bg-amber-500/20 border-amber-500/40 animate-pulse' :
                                                            status === 'SUSPENDED' ? 'bg-amber-500/20 border-amber-500/40' :
                                                                'bg-white/5 border-white/10'
                                                }`}>
                                                {status === 'COMPLETED' ? <CheckCircle2 size={12} className="text-emerald-400" /> :
                                                    status === 'RUNNING' ? <RefreshCw size={12} className="text-amber-400 animate-spin" /> :
                                                        status === 'PENDING' ? <RefreshCw size={12} className="text-amber-400 animate-spin-slow" /> :
                                                            status === 'SUSPENDED' ? <Circle size={10} className="text-amber-400" /> :
                                                                <Circle size={10} className="text-white/20" />}
                                            </div>
                                            <span className={`text-xs font-medium ${status === 'COMPLETED' ? 'text-emerald-400/80' :
                                                    status === 'RUNNING' ? 'text-white font-bold' :
                                                        status === 'PENDING' ? 'text-amber-400 font-bold' :
                                                            status === 'SUSPENDED' ? 'text-amber-400 font-medium' :
                                                                'text-white/30'
                                                }`}>
                                                {title}
                                            </span>
                                        </div>
                                    );
                                })}

                                {selectedWorkflow.status === 'RUNNING' && (
                                    <button
                                        className="mt-2 w-full py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-[0.15em] transition-all flex items-center justify-center gap-2"
                                        onClick={async () => {
                                            try {
                                                await DumontService.stopWorkflow(selectedWorkflow.id);
                                                const updated = await DumontService.getWorkflow(selectedWorkflow.id);
                                                setSelectedWorkflow(updated);
                                                loadHistory();
                                            } catch { /* ignore */ }
                                        }}
                                    >
                                        <StopCircle size={14} />
                                        Interromper Execução
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="p-4 border-t border-white/5">
                    <button
                        onClick={() => window.location.href = '/'}
                        className="w-full flex items-center justify-center gap-2 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all text-sm font-medium border border-white/5"
                    >
                        <ChevronLeft size={16} />
                        Voltar ao Dashboard
                    </button>
                </div>
            </aside>

            {/* Modal de Nova Demanda */}
            <Transition show={isModalOpen} as={React.Fragment}>
                <Dialog as="div" className="relative z-50" onClose={() => setIsModalOpen(false)}>
                    <Transition.Child
                        as={React.Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" />
                    </Transition.Child>

                    <div className="fixed inset-0 overflow-y-auto">
                        <div className="flex min-h-full items-center justify-center p-4">
                            <Transition.Child
                                as={React.Fragment}
                                enter="ease-out duration-300"
                                enterFrom="opacity-0 scale-95"
                                enterTo="opacity-100 scale-100"
                                leave="ease-in duration-200"
                                leaveFrom="opacity-100 scale-100"
                                leaveTo="opacity-0 scale-95"
                            >
                                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-[#121216] border border-white/10 p-6 shadow-2xl transition-all">
                                    <div className="flex items-center justify-between mb-6">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400">
                                                <Sparkles size={20} />
                                            </div>
                                            <Dialog.Title as="h3" className="text-lg font-bold text-white">
                                                Nova Demanda
                                            </Dialog.Title>
                                        </div>
                                        <button onClick={() => setIsModalOpen(false)} className="text-white/40 hover:text-white">
                                            <X size={20} />
                                        </button>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-[10px] uppercase tracking-widest text-white/40 font-bold mb-2">
                                                Título da Demanda
                                            </label>
                                            <input
                                                autoFocus
                                                type="text"
                                                disabled={creating}
                                                value={newDemandaTitle}
                                                onChange={(e) => setNewDemandaTitle(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && !creating && handleCreateDemanda()}
                                                placeholder={creating ? "Criando orquestrador..." : "Ex: Refatoração do Módulo de Vendas"}
                                                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 transition-all disabled:opacity-50"
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-8 flex gap-3">
                                        <button
                                            onClick={() => setIsModalOpen(false)}
                                            className="flex-1 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-bold text-white transition-all underline decoration-white/10 underline-offset-4"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={handleCreateDemanda}
                                            disabled={!newDemandaTitle.trim() || creating}
                                            className="flex-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 justify-center"
                                        >
                                            {creating && <RefreshCw size={16} className="animate-spin" />}
                                            {creating ? 'Iniciando...' : 'Iniciar Orquestraçao'}
                                        </button>
                                    </div>
                                </Dialog.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </Dialog>
            </Transition>


            {/* Main Content Area */}
            <main className="flex-1 flex flex-row relative">
                {/* Wallpaper/Gradient Decoration */}
                <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-600/10 blur-[120px] rounded-full -z-10" />
                <div className="absolute bottom-[-10%] left-[20%] w-[400px] h-[400px] bg-purple-600/10 blur-[120px] rounded-full -z-10" />

                {/* Área do Chat (Centro) */}
                <section className="flex-[1.2] flex flex-col border-r border-white/5 bg-black/10 backdrop-blur-sm">
                    <header className="p-4 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles size={18} className="text-indigo-400" />
                            <h2 className="font-semibold text-gray-200">
                                {selectedWorkflow ? selectedWorkflow.title : 'Orquestrador'}
                            </h2>
                            {account && (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 shadow-[0_0_12px_rgba(255,255,255,0.02)]">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                                    <span className="text-[9px] font-bold tracking-wider uppercase text-indigo-300">
                                        {account.name}
                                    </span>
                                </div>
                            )}
                        </div>
                        {selectedWorkflow && (
                            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
                                Realtime Sync
                            </div>
                        )}
                    </header>

                    <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 custom-scrollbar">
                        {selectedWorkflow ? (
                            <DumontChat
                                workflow={selectedWorkflow}
                                onPreview={(type, content) => setPreviewContent({ type, content })}
                                onWorkflowUpdated={(wf) => {
                                    setSelectedWorkflow(wf);
                                    loadHistory();
                                }}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full text-center px-12">
                                <div className="w-20 h-20 rounded-3xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-8 animate-pulse shadow-2xl shadow-indigo-500/20">
                                    <MessageSquare size={36} className="text-indigo-400" />
                                </div>
                                <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500 mb-4">
                                    Pronto para começar?
                                </h3>
                                <p className="text-gray-400 max-w-sm leading-relaxed text-sm">
                                    Selecione um atendimento no histórico ou clique em <strong>Nova Demanda</strong> para o Dumont iniciar a orquestração.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Área de Visualização (Direita) */}
                <section className="flex-[1.5] flex flex-col bg-black/30">
                    <header className="p-4 border-b border-white/5 flex items-center gap-2 bg-black/40">
                        <LayoutPanelLeft size={18} className="text-purple-400" />
                        <h2 className="font-semibold text-gray-200 uppercase tracking-widest text-[11px]">
                            {t('dumont:deliverables')}
                        </h2>
                    </header>

                    <div className="flex-1 overflow-y-auto p-8 flex flex-col items-center">
                        {previewContent ? (
                            <div className="w-full max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <DeliverablePreview
                                    type={previewContent.type}
                                    content={previewContent.content}
                                />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center mt-32 text-center max-w-xs">
                                <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-6 text-white/20">
                                    <LayoutPanelLeft size={32} />
                                </div>
                                <h3 className="text-lg font-medium text-white/60 mb-2">
                                    Aguardando Artefatos
                                </h3>
                                <p className="text-xs text-white/30 leading-relaxed italic">
                                    Os planos e protótipos aparecerão aqui conforme o Dumont for processando sua demanda.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </main>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
            `}</style>
        </div>
    );
};

export default DumontPage;
