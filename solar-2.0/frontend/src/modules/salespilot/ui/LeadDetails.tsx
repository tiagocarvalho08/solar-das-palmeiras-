import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { 
    User, Phone, Mail, Building2, Calendar, History, 
    MessageSquare, StickyNote, Plus, Brain, Sparkles, 
    ArrowRight, Zap, CheckCircle2, Search, ChevronRight,
    Filter, AlertCircle, Edit, DollarSign, Rocket as LucideRocket,
    CheckSquare
} from 'lucide-react';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { Modal } from '../../../core/ui/Modal';
import { salespilotApi } from '../api/salespilotApi';
import type { Lead } from '../api/salespilotApi';
import { AiSummaryCard } from './AiSummaryCard';
import { DumontRefinementModal } from './DumontRefinementModal';

export const LeadDetails: React.FC = () => {
    const { id } = useParams();
    const [lead, setLead] = useState<Lead | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [note, setNote] = useState('');
    const [isDumontOpen, setIsDumontOpen] = useState(false);
    const [nextActions, setNextActions] = useState<any[]>([]);
    const [availableCampaigns, setAvailableCampaigns] = useState<any[]>([]);
    const [isEnrolling, setIsEnrolling] = useState(false);
    const [isEventModalOpen, setIsEventModalOpen] = useState(false);
    const [isResponsibleModalOpen, setIsResponsibleModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editData, setEditData] = useState({ name: '', company: '', whatsapp: '', email: '' });
    const [users, setUsers] = useState<any[]>([]);
    const [eventData, setEventData] = useState({ type: 'NOTE', content: '', product: '', value: '', saleDate: new Date().toISOString().split('T')[0] });
    const [isEventDumontOpen, setIsEventDumontOpen] = useState(false);
    
    // Estados para o Modal de Execução de Ação
    const [isActionModalOpen, setIsActionModalOpen] = useState(false);
    const [selectedAction, setSelectedAction] = useState<any>(null);
    const [personalizedMessage, setPersonalizedMessage] = useState('');
    const [actionMessage, setActionMessage] = useState('');
    const [isPersonalizing, setIsPersonalizing] = useState(false);

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        if (!id) return;
        try {
            const [res, actions, campaigns, usersList] = await Promise.all([
                salespilotApi.getLeadById(id),
                salespilotApi.getNextActions(id),
                salespilotApi.getCampaigns(),
                salespilotApi.getUsers()
            ]);
            setLead(res);
            setNextActions(actions);
            setAvailableCampaigns(campaigns.filter((c: any) => c.isActive));
            setUsers(usersList);
        } catch (err) {
            console.error('Erro ao carregar dados do lead:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleEnroll = async (campaignId: string) => {
        if (!id) return;
        try {
            await salespilotApi.enrollLead(id, campaignId);
            setIsEnrolling(false);
            loadData();
        } catch (err) {
            console.error('Erro ao inscrever lead:', err);
        }
    };

    const handleExecuteAction = async (action: any) => {
        setSelectedAction(action);
        setIsActionModalOpen(true);
        setIsPersonalizing(true);
        setActionMessage('');
        try {
            const res = await salespilotApi.personalizeAction(id!, action.campaignId);
            setPersonalizedMessage(res.message);
        } catch (err) {
            console.error('Erro ao personalizar ação:', err);
        } finally {
            setIsPersonalizing(false);
        }
    };

    const handleCompleteAction = async () => {
        if (!id || !selectedAction) return;

        // 1. Abre o link imediatamente (evita bloqueio de popup)
        const channel = (selectedAction.channel || selectedAction.type || 'WHATSAPP').toUpperCase();
        if (channel.includes('WHATSAPP') || channel.includes('WA')) {
            let phone = lead?.whatsapp?.replace(/\D/g, '');
            if (phone) {
                if (!phone.startsWith('55') && (phone.length === 10 || phone.length === 11)) {
                    phone = `55${phone}`;
                }
                const text = encodeURIComponent(actionMessage || personalizedMessage || '');
                window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
            }
        }

        setIsSaving(true);
        try {
            const finalMessage = actionMessage || personalizedMessage || '';
            await salespilotApi.completeAction(id, selectedAction.campaignId, finalMessage);
            setIsActionModalOpen(false);
            setSelectedAction(null);
            setPersonalizedMessage('');
            setActionMessage('');
            loadData();
        } catch (err) {
            console.error('Erro ao completar ação:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleAddInteraction = async () => {
        if (!id || !note) return;
        setIsSaving(true);
        try {
            await salespilotApi.addInteraction(id, 'NOTE', note);
            setNote('');
            loadData();
        } catch (err) {
            console.error('Erro ao adicionar nota:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSaveEvent = async () => {
        if (!id || !eventData.content) return;
        setIsSaving(true);
        try {
            const metadata = (eventData.type === 'NEGOTIATION' || eventData.type === 'WON') ? { 
                product: (eventData as any).product, 
                value: (eventData as any).value,
                saleDate: eventData.type === 'WON' ? (eventData as any).saleDate : undefined
            } : undefined;

            await salespilotApi.addInteraction(
                id, 
                eventData.type as any, 
                eventData.content,
                metadata
            );
            setIsEventModalOpen(false);
            setEventData({ type: 'NOTE', content: '', product: '', value: '', saleDate: new Date().toISOString().split('T')[0] });
            loadData();
        } catch (err) {
            console.error('Erro ao salvar evento:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleUpdateLead = async () => {
        if (!id) return;
        setIsSaving(true);
        try {
            await salespilotApi.updateLead(id, editData);
            setIsEditModalOpen(false);
            loadData();
        } catch (err) {
            console.error('Erro ao atualizar lead:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleChangeResponsible = async (userId: string) => {
        if (!id) return;
        setIsSaving(true);
        try {
            await salespilotApi.updateResponsible(id, userId);
            setIsResponsibleModalOpen(false);
            loadData();
        } catch (err) {
            console.error('Erro ao alterar responsável:', err);
        } finally {
            setIsSaving(false);
        }
    };

    if (loading) return <div className="p-20 text-center font-black animate-pulse">CARREGANDO INTELIGÊNCIA...</div>;
    if (!lead) return <div className="p-20 text-center">Lead não encontrado.</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-12">
            {/* Header: Perfil Principal */}
            <header className="bg-white rounded-[3rem] p-10 border border-gray-100 shadow-2xl shadow-gray-200/50 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full -mr-32 -mt-32 blur-3xl -z-10" />
                
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8">
                    <div className="flex items-center gap-8">
                        <div className="w-24 h-24 bg-[#0F172A] rounded-[2rem] flex items-center justify-center text-white text-4xl font-black shadow-2xl shadow-blue-900/40">
                            {lead.name[0]}
                        </div>
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-4xl font-black text-[#0F172A] tracking-tighter">{lead.name}</h1>
                                <Badge variant="info" className="bg-blue-50 text-blue-600 border-blue-100 px-4 py-1 rounded-full text-xs font-black">
                                    {lead.status}
                                </Badge>
                                {lead.status === 'WON' && lead.saleDate && (
                                    <span className="bg-green-50 text-green-700 px-4 py-1 rounded-full text-[10px] font-black border border-green-100 uppercase tracking-widest flex items-center gap-2">
                                        <CheckCircle2 size={12} />
                                        Vendido em: {new Date(lead.saleDate).toLocaleDateString()}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-6 text-gray-400 font-bold text-sm">
                                <span className="flex items-center gap-2"><Building2 size={16} /> {lead.company || 'Pessoa Física'}</span>
                                <span className="flex items-center gap-2"><Phone size={16} /> {lead.whatsapp || 'Não informado'}</span>
                                <span className="flex items-center gap-2"><Mail size={16} /> {lead.email || 'Não informado'}</span>
                            </div>
                        </div>
                    </div>

                        <div className="flex gap-3 w-full lg:w-auto">
                            <Button 
                                variant="outline" 
                                onClick={() => {
                                    setEditData({
                                        name: lead.name,
                                        company: lead.company || '',
                                        whatsapp: lead.whatsapp || '',
                                        email: lead.email || ''
                                    });
                                    setIsEditModalOpen(true);
                                }}
                                className="flex-1 lg:flex-none bg-white border-2 border-gray-100 text-blue-600 font-black px-6 py-4 rounded-2xl hover:border-blue-200 transition-all"
                            >
                                <Edit size={18} className="mr-2" />
                                Editar Perfil
                            </Button>
                            <Button 
                                variant="outline" 
                                onClick={() => setIsResponsibleModalOpen(true)}
                                className="flex-1 lg:flex-none bg-white border-2 border-gray-100 text-[#0F172A] font-black px-6 py-4 rounded-2xl hover:border-blue-200 transition-all"
                            >
                                <User size={18} className="mr-2" />
                                Alterar Responsável
                            </Button>
                        </div>
                </div>
            </header>

            {/* Dashboard 360 Content Area */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Coluna Esquerda: Análise Dumont IA */}
                <div className="lg:col-span-1 space-y-10">
                    <div className="bg-[#0F172A] rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-900/20 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                            <Brain size={120} />
                        </div>
                        <div className="relative">
                            <div className="flex items-center gap-2 mb-6">
                                <Sparkles className="text-blue-400" size={20} />
                                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">Score de Fechamento</span>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-7xl font-black tracking-tighter">{lead.closureProbability ?? 0}</span>
                                <span className="text-2xl font-black text-blue-400">%</span>
                            </div>
                            <p className="mt-6 text-gray-400 font-bold leading-relaxed">
                                {(lead.closureProbability ?? 0) > 70 
                                    ? "Alta propensão de fechamento detectada. O lead demonstra urgência e alinhamento com a solução."
                                    : "Engajamento moderado. Recomenda-se nutrição com casos de sucesso antes da proposta final."}
                            </p>
                        </div>
                    </div>

                    {/* Dados Estratégicos */}
                    <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-2xl shadow-gray-200/50">
                        <div className="flex items-center gap-3 mb-8">
                            <User className="text-blue-600" size={24} />
                            <h3 className="text-xl font-black text-[#0F172A]">DADOS ESTRATÉGICOS</h3>
                        </div>
                        <div className="space-y-6">
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Responsável</p>
                                <p className="font-bold text-[#0F172A]">{lead.responsible?.fullName || lead.responsible?.name || 'Não atribuído'}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Valor em Negociação</p>
                                <p className="text-2xl font-black text-blue-600">
                                    {Number((Number(lead.negotiationValue) || 0) + (lead.products?.reduce((sum, p) => sum + Number(p.value), 0) || 0)).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase mb-1">Data de Cadastro</p>
                                <p className="font-bold text-[#0F172A]">{new Date(lead.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Coluna Central: Próximas Ações */}
                <div className="lg:col-span-2 space-y-10">
                    {/* Resumo Estratégico IA */}
                    <AiSummaryCard leadId={lead.id} initialSummary={lead.aiSummary || ''} />

                    <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-2xl shadow-gray-200/50">
                        <div className="flex justify-between items-center mb-10">
                            <div className="flex items-center gap-3">
                                <LucideRocket size={24} className="text-orange-500" />
                                <h3 className="text-xl font-black text-[#0F172A]">PRÓXIMAS AÇÕES SUGERIDAS</h3>
                            </div>
                            <div className="flex gap-2">
                                <Button 
                                    variant="outline" 
                                    onClick={() => setIsEnrolling(!isEnrolling)}
                                    className="text-orange-600 border-orange-100 font-black hover:bg-orange-50"
                                >
                                    <Zap size={18} className="mr-2" />
                                    Inscrever em Campanha
                                </Button>
                                {isEnrolling && (
                                    <div className="absolute right-0 mt-12 w-72 bg-white rounded-3xl shadow-2xl border border-gray-100 p-4 z-50 animate-in fade-in zoom-in-95">
                                        <p className="text-[10px] font-black text-gray-400 uppercase mb-4 px-2">Escolha a Estratégia</p>
                                        <div className="space-y-1 max-h-60 overflow-y-auto">
                                            {Array.isArray(availableCampaigns) && availableCampaigns.length > 0 ? availableCampaigns.map(c => (
                                                <button 
                                                    key={c.id} 
                                                    onClick={() => handleEnroll(c.id)}
                                                    className="w-full text-left p-4 hover:bg-blue-50 rounded-2xl transition-all group"
                                                >
                                                    <p className="font-bold text-gray-800 group-hover:text-blue-700">{c.name || c.title}</p>
                                                    <p className="text-[10px] text-gray-400 font-bold uppercase">{c.steps?.length || 0} Passos</p>
                                                </button>
                                            )) : (
                                                <p className="p-4 text-xs text-gray-400 italic text-center">Nenhuma campanha estratégica ativa disponível.</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {Array.isArray(nextActions) && nextActions.length > 0 ? nextActions.map((action: any, idx: number) => (
                                <div key={idx} className={`flex items-start gap-4 border-t border-gray-50 pt-6 mt-6 ${action.isOverdue ? 'animate-pulse' : ''}`}>
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                                        action.isOverdue ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                                    }`}>
                                        {action.channel === 'WHATSAPP' ? <MessageSquare size={20} /> : <Mail size={20} />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase">{action.campaignName}</span>
                                                    {action.isOverdue && <Badge variant="error" className="text-[8px]">ATRASADO</Badge>}
                                                </div>
                                                <h4 className="font-black text-[#0F172A]">{action.content}</h4>
                                                <p className="text-xs text-gray-500 font-medium mt-1">Gatilho: {action.waitTime}</p>
                                            </div>
                                            <Button 
                                                variant="primary" 
                                                onClick={() => handleExecuteAction(action)}
                                                className="bg-blue-600 hover:bg-blue-700 text-white font-black px-6 py-2 rounded-xl text-xs"
                                            >
                                                Executar
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )) : (
                                <div className="text-center py-10 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                                    <CheckCircle2 className="mx-auto text-green-500 mb-2" size={32} />
                                    <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Tudo em dia!</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Timeline 360º */}
                    <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-xl">
                         <div className="flex justify-between items-center mb-10">
                             <h3 className="text-2xl font-black text-[#0F172A] flex items-center gap-3">
                                 <History className="text-blue-600" size={28} />
                                 Timeline 360º
                             </h3>
                             <Button 
                                variant="ghost" 
                                onClick={() => setIsEventModalOpen(true)}
                                className="text-blue-600 font-black hover:bg-blue-50"
                            >
                                <Plus size={18} className="mr-2" />
                                Registrar Evento
                            </Button>
                         </div>
                         
                         <div className="relative pl-12 space-y-12 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-1 before:bg-gray-100">
                             {Array.isArray((lead as any).interactions) && (lead as any).interactions.length > 0 ? (lead as any).interactions.slice().reverse().map((it: any, idx: number) => (
                                 <div key={it.id} className="relative group animate-in slide-in-from-left duration-500" style={{ animationDelay: `${idx * 100}ms` }}>
                                     <div className="absolute -left-12 top-0 w-10 h-10 rounded-2xl bg-white border-2 border-gray-100 shadow-sm z-10 flex items-center justify-center group-hover:border-blue-400 transition-all">
                                         {it.type === 'WHATSAPP' ? <MessageSquare size={16} className="text-green-500" /> : 
                                          it.type === 'MEETING' ? <Calendar size={16} className="text-purple-500" /> :
                                          it.type === 'CALL' ? <Phone size={16} className="text-orange-500" /> :
                                          it.type === 'NEGOTIATION' ? <DollarSign size={16} className="text-blue-600" /> :
                                          it.type === 'WON' ? <CheckCircle2 size={16} className="text-green-600" /> :
                                          it.type === 'TASK' ? <CheckSquare size={16} className="text-indigo-600" /> :
                                          it.type === 'MEETING_MINUTES' ? <Brain size={16} className="text-blue-600" /> :
                                          <StickyNote size={16} className="text-blue-500" />}
                                     </div>
                                     <div className="bg-gray-50/50 p-6 rounded-[2rem] border border-gray-100 hover:border-blue-100 hover:bg-white transition-all">
                                         <div className="flex justify-between items-center mb-3">
                                             <Badge variant="neutral" className="font-black text-[10px] uppercase">{it.type}</Badge>
                                             <span className="text-xs text-gray-400 font-bold">{new Date(it.createdAt).toLocaleString()}</span>
                                         </div>
                                         <p className="text-gray-700 font-medium leading-relaxed">{it.content}</p>
                                     </div>
                                 </div>
                             )) : (
                                 <div className="py-12 text-center text-gray-400 italic">
                                     Nenhuma interação registrada ainda.
                                 </div>
                             )}
                         </div>
                    </div>

                    {/* Notas Estratégicas */}
                    <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-xl">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                                <StickyNote className="text-amber-600" size={24} />
                            </div>
                            <h3 className="text-xl font-black text-[#0F172A]">Notas Estratégicas</h3>
                        </div>
                        <div className="relative group">
                            <textarea 
                                className="w-full bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-[2rem] p-8 text-lg text-[#0F172A] font-medium transition-all outline-none resize-none"
                                rows={6}
                                placeholder="Insights rápidos sobre o lead..."
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                            />
                            <button 
                                onClick={() => setIsDumontOpen(true)}
                                className="absolute top-6 right-6 p-4 bg-blue-600 text-white rounded-2xl shadow-xl shadow-blue-500/30 hover:scale-110 active:scale-95 transition-all flex items-center gap-2 font-black"
                            >
                                <Brain size={20} />
                                Dumont Auxiliar
                            </button>
                        </div>
                        <div className="flex justify-end mt-6">
                            <Button 
                                onClick={handleAddInteraction}
                                disabled={isSaving || !note}
                                className="bg-[#0F172A] hover:bg-black text-white font-black px-10 py-4 rounded-2xl shadow-xl"
                            >
                                {isSaving ? 'Salvando...' : 'Salvar Nota'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modais */}
            
            {/* Modal: Executar Ação */}
            <Modal
                isOpen={isActionModalOpen}
                onClose={() => setIsActionModalOpen(false)}
                title="Executar Ação de Campanha"
                size="lg"
            >
                <div className="space-y-8 p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-gray-50 rounded-3xl p-6 border border-gray-100">
                            <p className="text-[10px] font-black text-gray-400 uppercase mb-3 tracking-widest">Mensagem Base da Régua</p>
                            <p className="text-gray-500 font-medium italic text-sm">{selectedAction?.content}</p>
                        </div>

                        <div 
                            className="bg-blue-50 rounded-3xl p-6 border border-blue-100 relative group cursor-pointer hover:bg-blue-50 transition-all"
                            onClick={() => setActionMessage(personalizedMessage)}
                        >
                            <div className="absolute -top-3 right-6 bg-blue-600 text-white text-[8px] font-black px-3 py-1 rounded-full shadow-lg group-hover:scale-110 transition-all flex items-center gap-1">
                                <Sparkles size={10} /> DUMONT ADAPTADO
                            </div>
                            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3">Sugestão do Copilot</p>
                            {isPersonalizing ? (
                                <div className="flex items-center gap-2 text-blue-400 font-bold animate-pulse py-4">
                                    <Brain size={16} className="animate-bounce" />
                                    <span>Analisando resumo do lead...</span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <p className="text-blue-900 font-bold text-sm leading-relaxed whitespace-pre-wrap">{personalizedMessage}</p>
                                    <div className="flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase opacity-0 group-hover:opacity-100 transition-all">
                                        <ArrowRight size={12} /> Clique para utilizar este texto
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-4">
                        <p className="text-[10px] font-black text-gray-400 uppercase mb-2 tracking-widest">Mensagem Final para Envio</p>
                        <textarea 
                            className="w-full bg-white border-2 border-gray-100 focus:border-blue-500 rounded-[1.5rem] p-6 text-sm font-medium outline-none resize-none transition-all shadow-inner"
                            rows={5}
                            placeholder="Edite a mensagem antes de enviar..."
                            value={actionMessage || personalizedMessage}
                            onChange={(e) => setActionMessage(e.target.value)}
                        />
                    </div>

                    <div className="flex items-center justify-between p-6 bg-[#0F172A] rounded-[2.5rem] text-white">
                        <div className="flex items-center gap-4 pl-2">
                            <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center text-green-400">
                                <MessageSquare size={24} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Canal</p>
                                <p className="font-bold">{selectedAction?.channel || 'WhatsApp'}</p>
                            </div>
                        </div>
                        <Button 
                            variant="primary" 
                            onClick={handleCompleteAction}
                            disabled={isSaving || isPersonalizing}
                            className="bg-green-600 hover:bg-green-700 text-white font-black px-12 py-6 rounded-[1.5rem] shadow-xl shadow-green-500/20 flex items-center gap-3 transform hover:scale-105 transition-all"
                        >
                            {isSaving ? 'Enviando...' : 'ENVIAR AGORA'}
                            <ArrowRight size={20} />
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Editar Perfil (PREMIUM) */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Editar Perfil do Lead"
                size="md"
            >
                <div className="p-8 space-y-6 bg-white rounded-b-[2.5rem]">
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-6">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Nome do Lead</label>
                                <input 
                                    type="text" 
                                    value={editData.name}
                                    onChange={(e) => setEditData({...editData, name: e.target.value})}
                                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Empresa</label>
                                <input 
                                    type="text" 
                                    value={editData.company}
                                    onChange={(e) => setEditData({...editData, company: e.target.value})}
                                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">WhatsApp</label>
                                    <input 
                                        type="text" 
                                        value={editData.whatsapp}
                                        onChange={(e) => setEditData({...editData, whatsapp: e.target.value})}
                                        className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">E-mail</label>
                                    <input 
                                        type="email" 
                                        value={editData.email}
                                        onChange={(e) => setEditData({...editData, email: e.target.value})}
                                        className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-50">
                        <Button variant="ghost" onClick={() => setIsEditModalOpen(false)} className="font-bold">Cancelar</Button>
                        <Button 
                            variant="primary" 
                            onClick={handleUpdateLead}
                            disabled={isSaving}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 py-4 rounded-2xl shadow-xl"
                        >
                            {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal: Alterar Responsável (PREMIUM VERSION) */}
            <Modal
                isOpen={isResponsibleModalOpen}
                onClose={() => setIsResponsibleModalOpen(false)}
                title="Transferir Lead"
                size="md"
            >
                <div className="p-8 space-y-8 bg-white rounded-b-[2.5rem]">
                    {/* Header do Modal com Busca */}
                    <div className="space-y-4">
                        <p className="text-gray-500 font-bold text-sm">Selecione o novo consultor estratégico para assumir este atendimento.</p>
                        <div className="relative group">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors">
                                <Search size={20} />
                            </div>
                            <input 
                                type="text"
                                placeholder="Procurar consultor por nome ou cargo..."
                                className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 focus:bg-white rounded-2xl py-4 pl-12 pr-4 font-bold text-[#0F172A] outline-none transition-all shadow-sm"
                                onChange={(e) => {
                                    const term = e.target.value.toLowerCase();
                                    // A filtragem pode ser feita no estado ou localmente no map
                                    setUsers(prev => prev.map(u => ({
                                        ...u,
                                        _isHidden: term && !u.name?.toLowerCase().includes(term) && !u.fullName?.toLowerCase().includes(term)
                                    })));
                                }}
                            />
                        </div>
                    </div>

                    {/* Lista de Usuários Estilizada */}
                    <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                        {Array.isArray(users) && users.filter(u => !u._isHidden).length > 0 ? (
                            users.filter(u => !u._isHidden).map(u => (
                                <button 
                                    key={u.id}
                                    onClick={() => handleChangeResponsible(u.id)}
                                    disabled={isSaving}
                                    className="w-full group relative overflow-hidden bg-white hover:bg-blue-50 border border-gray-100 hover:border-blue-200 p-5 rounded-3xl transition-all duration-300 flex items-center justify-between shadow-sm hover:shadow-xl hover:shadow-blue-500/10 disabled:opacity-50"
                                >
                                    <div className="flex items-center gap-5">
                                        {/* Avatar Premium */}
                                        <div className="relative">
                                            <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg group-hover:scale-110 transition-transform">
                                                {u.fullName ? u.fullName[0] : (u.name ? u.name[0] : 'U')}
                                            </div>
                                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-4 border-white rounded-full" />
                                        </div>

                                        <div className="text-left">
                                            <h4 className="font-black text-[#0F172A] text-lg group-hover:text-blue-700 transition-colors">
                                                {u.fullName || u.name || 'Consultor'}
                                            </h4>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="neutral" className="bg-gray-100 text-[9px] font-black uppercase px-2 py-0.5 rounded-lg">
                                                    {u.role || 'Consultor'}
                                                </Badge>
                                                <span className="text-[10px] text-gray-400 font-bold">• Ativo agora</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all transform translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100">
                                        <ChevronRight size={20} />
                                    </div>
                                </button>
                            ))
                        ) : (
                            <div className="py-12 text-center space-y-3 bg-gray-50 rounded-[2.5rem] border-2 border-dashed border-gray-200">
                                <Filter className="mx-auto text-gray-300" size={40} />
                                <p className="text-gray-400 font-bold">Nenhum consultor encontrado.</p>
                            </div>
                        )}
                    </div>

                    {/* Footer Informativo */}
                    <div className="pt-4 border-t border-gray-50 flex items-center gap-3 text-gray-400">
                        <AlertCircle size={16} />
                        <p className="text-[10px] font-bold uppercase tracking-widest">O novo responsável será notificado instantaneamente pelo Dumont.</p>
                    </div>
                </div>
            </Modal>

            {/* Modal: Registrar Evento */}
            <Modal
                isOpen={isEventModalOpen}
                onClose={() => setIsEventModalOpen(false)}
                title="Registrar Novo Evento"
                size="lg"
            >
                <div className="p-6 space-y-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { id: 'NOTE', label: 'Nota/Insight', icon: <StickyNote size={20} />, color: 'text-blue-600' },
                            { id: 'CALL', label: 'Chamada', icon: <Phone size={20} />, color: 'text-orange-600' },
                            { id: 'MEETING', label: 'Reunião', icon: <Calendar size={20} />, color: 'text-purple-600' },
                            { id: 'TASK', label: 'Tarefa', icon: <CheckSquare size={20} />, color: 'text-indigo-600' },
                            { id: 'NEGOTIATION', label: 'Negociação', icon: <DollarSign size={20} />, color: 'text-blue-600' },
                            { id: 'WON', label: 'Ganho', icon: <CheckCircle2 size={20} />, color: 'text-green-600' }
                        ].map(type => (
                            <button
                                key={type.id}
                                onClick={() => setEventData({ ...eventData, type: type.id })}
                                className={`p-4 rounded-[1.5rem] border-2 transition-all flex flex-col items-center gap-2 ${
                                    eventData.type === type.id ? 'border-blue-600 bg-blue-50/50' : 'border-gray-50 bg-white hover:border-gray-200'
                                }`}
                            >
                                <div className={`w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center ${type.color}`}>
                                    {type.icon}
                                </div>
                                <span className="font-black text-[9px] uppercase tracking-widest">{type.label}</span>
                            </button>
                        ))}
                    </div>

                    {(eventData.type === 'NEGOTIATION' || eventData.type === 'WON') && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Nome do Produto</label>
                                <input 
                                    type="text"
                                    placeholder="Ex: Consultoria Premium"
                                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                    value={eventData.product}
                                    onChange={(e) => setEventData({...eventData, product: e.target.value})}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Valor (R$)</label>
                                <input 
                                    type="number"
                                    placeholder="0,00"
                                    className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                    value={eventData.value}
                                    onChange={(e) => setEventData({...eventData, value: e.target.value})}
                                />
                            </div>
                            {eventData.type === 'WON' && (
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-2">Data da Venda</label>
                                    <input 
                                        type="date"
                                        className="w-full bg-gray-50 border-2 border-gray-100 focus:border-blue-500 rounded-2xl p-4 font-bold outline-none transition-all"
                                        value={eventData.saleDate}
                                        onChange={(e) => setEventData({...eventData, saleDate: e.target.value})}
                                    />
                                </div>
                            )}
                        </div>
                    )}

                    <div className="relative">
                        <textarea
                            className="w-full bg-gray-50 border-2 border-transparent focus:border-blue-500 focus:bg-white rounded-[2rem] p-8 text-lg text-[#0F172A] font-medium transition-all outline-none resize-none"
                            rows={5}
                            placeholder="Descreva o que aconteceu neste evento..."
                            value={eventData.content}
                            onChange={(e) => setEventData({ ...eventData, content: e.target.value })}
                        />
                        <button 
                            onClick={() => setIsEventDumontOpen(true)}
                            className="absolute top-1/2 -translate-y-1/2 right-6 p-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl shadow-xl shadow-blue-500/40 hover:scale-110 active:scale-95 transition-all flex items-center gap-3 font-black group"
                        >
                            <Brain size={20} className="group-hover:animate-bounce" />
                            Dumont Auxiliar
                        </button>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsEventModalOpen(false)} className="rounded-xl font-bold">Cancelar</Button>
                        <Button 
                            variant="primary" 
                            onClick={handleSaveEvent} 
                            disabled={isSaving || !eventData.content.trim()}
                            className="bg-[#0F172A] text-white font-black px-12 py-5 rounded-2xl text-lg shadow-xl"
                        >
                            {isSaving ? 'Salvando...' : 'Confirmar Registro'}
                        </Button>
                    </div>
                </div>
            </Modal>

            <DumontRefinementModal 
                isOpen={isEventDumontOpen}
                onClose={() => setIsEventDumontOpen(false)}
                originalText={eventData.content}
                onAccept={(refined) => {
                    setEventData(prev => ({ ...prev, content: refined }));
                    setIsEventDumontOpen(false);
                }}
            />

            <DumontRefinementModal 
                isOpen={isDumontOpen}
                onClose={() => setIsDumontOpen(false)}
                originalText={note}
                onAccept={(refined) => {
                    setNote(refined);
                    setIsDumontOpen(false);
                }}
            />
        </div>
    );
};
