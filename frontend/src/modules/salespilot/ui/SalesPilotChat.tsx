import React, { useState, useEffect } from 'react';
import { X, Sparkles, Send, Brain, UserCheck, Calendar, MessageSquare, Search, Plus, CheckCircle2 } from 'lucide-react';
import { Button } from '../../../core/ui/Button';
import { salespilotApi } from '../api/salespilotApi';
import { useAuth } from '../../auth/context/AuthContext';

interface SalesPilotChatProps {
    isOpen: boolean;
    onClose: () => void;
}

export const SalesPilotChat: React.FC<SalesPilotChatProps> = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const [minuteText, setMinuteText] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [result, setResult] = useState<any>(null);
    const [currentMinute, setCurrentMinute] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [leads, setLeads] = useState<any[]>([]);
    const [leadSearch, setLeadSearch] = useState('');
    const [createdTaskIds, setCreatedTaskIds] = useState<number[]>([]);

    useEffect(() => {
        if (isOpen) {
            salespilotApi.getLeads().then(setLeads).catch(console.error);
        }
    }, [isOpen]);

    const filteredLeads = leads.filter(l => 
        l.name.toLowerCase().includes(leadSearch.toLowerCase()) || 
        (l.company && l.company.toLowerCase().includes(leadSearch.toLowerCase()))
    ).slice(0, 5);

    const handleProcess = async () => {
        if (!minuteText.trim() || !user?.id) return;
        setIsProcessing(true);
        try {
            const res = await salespilotApi.processMinute(minuteText, user.id);
            setResult(res);
            setCurrentMinute(minuteText);
            setMinuteText('');
        } catch (err) {
            console.error('Erro ao processar ata:', err);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleCreateSingleTask = async (task: any, index: number) => {
        if (!result.leadMatch?.id || !user?.id) return;
        try {
            await salespilotApi.confirmSuggestions(user.id, {
                leadMatch: result.leadMatch,
                suggestedTasks: [task],
                interactionType: 'TASK',
                minuteText: `Tarefa individual criada via Copilot: ${task.title}`
            });
            setCreatedTaskIds([...createdTaskIds, index]);
        } catch (err) {
            console.error('Erro ao criar tarefa individual:', err);
        }
    };

    const handleConfirm = async () => {
        if (!result || !user?.id) return;
        setIsSaving(true);
        try {
            const pendingTasks = result.suggestedTasks.filter((_: any, i: number) => !createdTaskIds.includes(i));
            
            await salespilotApi.confirmSuggestions(user.id, {
                leadMatch: result.leadMatch,
                suggestedTasks: pendingTasks,
                interactionType: result.interactionType,
                minuteText: currentMinute
            });
            onClose();
            setResult(null);
            setCurrentMinute('');
            setCreatedTaskIds([]);
        } catch (err) {
            console.error('Erro ao confirmar sugestões:', err);
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex justify-end">
            {/* Overlay */}
            <div 
                className="absolute inset-0 bg-[#0F172A]/40 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={onClose}
            />

            {/* Drawer */}
            <aside className="relative w-full max-w-[500px] bg-[#F8FAFC] h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white relative overflow-hidden">
                    <Sparkles className="absolute -right-4 -top-4 text-white/10" size={120} />
                    <div className="relative flex justify-between items-start">
                        <div>
                            <h3 className="text-3xl font-black tracking-tight">Copilot de Vendas</h3>
                            <div className="flex items-center gap-2 mt-1 opacity-80">
                                <Brain size={14} />
                                <span className="text-[10px] font-bold uppercase tracking-widest">Inteligência Estratégica</span>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                    {!result ? (
                        <div className="space-y-6">
                            <div className="bg-blue-600/5 border border-blue-100 p-6 rounded-[2rem] relative overflow-hidden">
                                <Brain className="absolute -right-4 -bottom-4 text-blue-600/10" size={100} />
                                <h4 className="text-blue-700 font-black text-sm mb-2">O que eu posso fazer?</h4>
                                <p className="text-blue-900/70 text-xs leading-relaxed font-medium">
                                    Mande uma <strong>ata</strong>, uma <strong>nota estratégica</strong> ou dê um <strong>comando direto</strong> (ex: "Criar tarefa para enviar proposta para o lead X").
                                </p>
                            </div>

                            <div className="relative">
                                <textarea 
                                    className="w-full h-64 bg-white border-2 border-gray-100 focus:border-blue-600 rounded-[2rem] p-6 text-sm font-medium outline-none transition-all shadow-inner resize-none"
                                    placeholder="Ex: Anote que o Carlos da TechFlow aprovou o projeto. Crie uma tarefa de contrato para amanhã."
                                    value={minuteText}
                                    onChange={(e) => setMinuteText(e.target.value)}
                                />
                                <button 
                                    onClick={handleProcess}
                                    disabled={isProcessing || !minuteText.trim()}
                                    className="absolute bottom-6 right-6 p-4 bg-blue-600 text-white rounded-2xl shadow-xl hover:scale-110 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all"
                                >
                                    {isProcessing ? <Sparkles className="animate-spin" /> : <Send size={20} />}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            {/* Lead Status */}
                            <div className="bg-white border-2 border-gray-100 rounded-[2rem] p-6 shadow-sm">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className={`p-2 rounded-xl ${result.leadMatch?.id ? 'bg-green-100 text-green-600' : 'bg-orange-100 text-orange-600'}`}>
                                        <UserCheck size={20} />
                                    </div>
                                    <h4 className="font-black text-gray-900 uppercase text-xs">Identificação do Lead</h4>
                                </div>

                                {!result.leadMatch?.id ? (
                                    <div className="space-y-4">
                                        <div className="relative">
                                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                                            <input 
                                                type="text"
                                                placeholder="Buscar lead por nome ou empresa..."
                                                className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold outline-none focus:border-blue-600 transition-all"
                                                value={leadSearch}
                                                onChange={(e) => setLeadSearch(e.target.value)}
                                            />
                                        </div>
                                        
                                        {leadSearch && (
                                            <div className="space-y-2 max-h-48 overflow-y-auto p-2 bg-gray-50 rounded-2xl border-2 border-gray-100">
                                                {filteredLeads.length > 0 ? filteredLeads.map(l => (
                                                    <button
                                                        key={l.id}
                                                        onClick={() => {
                                                            setResult({
                                                                ...result,
                                                                leadMatch: { id: l.id, name: l.name, confidence: 'high' }
                                                            });
                                                            setLeadSearch('');
                                                        }}
                                                        className="w-full text-left p-3 hover:bg-blue-600 hover:text-white rounded-xl transition-all flex items-center justify-between group"
                                                    >
                                                        <div>
                                                            <p className="font-black text-sm">{l.name}</p>
                                                            <p className="text-[10px] opacity-70 font-bold uppercase">{l.company || 'Individual'}</p>
                                                        </div>
                                                        <Plus size={16} className="opacity-0 group-hover:opacity-100" />
                                                    </button>
                                                )) : (
                                                    <p className="text-center py-4 text-xs text-gray-400 font-bold">Nenhum lead encontrado.</p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-2xl border border-green-100">
                                        <div>
                                            <p className="text-green-800 font-black">{result.leadMatch.name}</p>
                                            <p className="text-[10px] font-bold text-green-600 uppercase">Lead Vinculado</p>
                                        </div>
                                        <Button variant="ghost" size="sm" onClick={() => setResult({...result, leadMatch: null})}>Alterar</Button>
                                    </div>
                                )}

                                {result.aiResponse && (
                                    <div className="mt-4 p-4 bg-blue-50/50 rounded-2xl border border-blue-100/50 flex gap-3">
                                        <Sparkles className="text-blue-600 shrink-0" size={16} />
                                        <p className="text-xs text-blue-800 font-medium leading-relaxed">
                                            {result.aiResponse}
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Tasks */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-3 px-2">
                                    <Calendar size={18} className="text-blue-600" />
                                    <h4 className="font-black text-[10px] text-gray-400 uppercase tracking-widest">Ações Sugeridas</h4>
                                </div>
                                {result.suggestedTasks.map((task: any, i: number) => (
                                    <div key={i} className={`bg-white border-2 p-5 rounded-3xl shadow-sm transition-all group relative overflow-hidden ${createdTaskIds.includes(i) ? 'border-green-200 bg-green-50/30' : 'border-gray-100 hover:border-blue-200'}`}>
                                        {createdTaskIds.includes(i) && (
                                            <div className="absolute top-4 right-4 text-green-600 animate-in zoom-in">
                                                <CheckCircle2 size={20} />
                                            </div>
                                        )}
                                        <div className="flex justify-between items-start mb-2 pr-8">
                                            <h5 className={`font-black tracking-tight ${createdTaskIds.includes(i) ? 'text-green-800' : 'text-gray-900 group-hover:text-blue-600'}`}>{task.title}</h5>
                                        </div>
                                        <p className="text-xs text-gray-500 font-medium leading-relaxed mb-4">{task.description}</p>
                                        
                                        {!createdTaskIds.includes(i) && (
                                            <div className="flex justify-between items-center">
                                                <span className="text-[10px] font-black text-blue-600/50 uppercase">
                                                    {task.dueDate ? `Prazo: ${new Date(task.dueDate).toLocaleDateString()}` : 'Sem prazo'}
                                                </span>
                                                <Button 
                                                    size="sm" 
                                                    onClick={() => handleCreateSingleTask(task, i)}
                                                    disabled={!result.leadMatch?.id}
                                                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl h-8 px-4 text-[10px] font-black"
                                                >
                                                    CRIAR AGORA
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-3 pt-4">
                                <Button 
                                    variant="outline"
                                    onClick={() => {
                                        setResult(null);
                                        setCreatedTaskIds([]);
                                    }}
                                    className="flex-1 rounded-2xl font-black py-6 border-2"
                                >
                                    Nova Ata
                                </Button>
                                <Button 
                                    onClick={handleConfirm}
                                    disabled={isSaving || !result.leadMatch?.id || (result.suggestedTasks.length > 0 && createdTaskIds.length === result.suggestedTasks.length)}
                                    className="flex-1 bg-[#0F172A] hover:bg-black text-white rounded-2xl font-black py-6 shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isSaving ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Salvando...
                                        </>
                                    ) : (
                                        createdTaskIds.length > 0 ? 'Concluir e Sair' : 'Criar Tudo e Sair'
                                    )}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Message */}
                <div className="p-6 bg-gray-50 border-t border-gray-100 flex items-center gap-3">
                    <MessageSquare size={16} className="text-gray-400" />
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        A IA processa apenas o contexto de vendas. Dados sensíveis são protegidos.
                    </p>
                </div>
            </aside>
        </div>
    );
};
