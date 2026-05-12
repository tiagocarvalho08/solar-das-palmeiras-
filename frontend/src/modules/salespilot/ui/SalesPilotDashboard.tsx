import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { salespilotApi } from '../api/salespilotApi';
import type { Lead } from '../api/salespilotApi';
import { useAuth } from '../../auth/context/AuthContext';
import { 
    Users, Rocket, Brain, Plus, ArrowRight, ChevronRight,
    TrendingUp, MessageSquare, Target, Calendar, Sparkles, HelpCircle, Zap 
} from 'lucide-react';
import { Modal } from '../../../core/ui/Modal';

export const SalesPilotDashboard: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [leads, setLeads] = useState<Lead[]>([]);
    const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
    const [newLead, setNewLead] = useState({ name: '', company: '', whatsapp: '', email: '' });
    const [newLeadProducts, setNewLeadProducts] = useState<{ name: string, value: number }[]>([]);
    const [alerts, setAlerts] = useState<any[]>([]);

    useEffect(() => {
        const load = async () => {
            try {
                const [leadsRes, alertsRes] = await Promise.all([
                    salespilotApi.getLeads(),
                    salespilotApi.getDashboardAlerts()
                ]);
                setLeads(leadsRes);
                setAlerts(alertsRes);
            } catch (err) {
                console.error(err);
            }
        };
        load();
    }, [user]);

    const totalPipelineValue = leads
        .filter(l => l.status !== 'WON')
        .reduce((acc, lead) => {
            const productsTotal = lead.products?.reduce((sum, p) => sum + Number(p.value), 0) || 0;
            const negotiationTotal = Number(lead.negotiationValue) || 0;
            return acc + productsTotal + negotiationTotal;
        }, 0);

    const handleSaveLead = async () => {
        try {
            const savedLead = await salespilotApi.createLead({ 
                ...newLead, 
                responsibleId: user?.id 
            });
            if (newLeadProducts.length > 0) {
                await salespilotApi.setLeadProducts(savedLead.id, newLeadProducts);
            }
            setIsLeadModalOpen(false);
            setNewLead({ name: '', company: '', whatsapp: '', email: '' });
            setNewLeadProducts([]);
            // Reload leads
            const leadsRes = await salespilotApi.getLeads();
            setLeads(leadsRes);
        } catch (err) {
            console.error(err);
        }
    };

    const formatWhatsApp = (value: string) => {
        const numbers = value.replace(/\D/g, '').substring(0, 11);
        if (numbers.length <= 11) {
            if (numbers.length > 2) {
                return `(${numbers.substring(0, 2)}) ${numbers.substring(2, 7)}${numbers.length > 7 ? '-' + numbers.substring(7, 11) : numbers.substring(7)}`;
            }
            return numbers;
        }
        return numbers;
    };

    const totalWonValue = leads.filter(l => l.status === 'WON').reduce((acc, lead) => {
        const productsTotal = lead.products?.reduce((sum, p) => sum + Number(p.value), 0) || 0;
        const negotiationTotal = Number(lead.negotiationValue) || 0;
        return acc + productsTotal + negotiationTotal;
    }, 0);

    const engagedLeads = leads.filter(l => (l.closureProbability || 0) >= 70);
    const avgClosureScore = engagedLeads.length > 0 
        ? Math.round(engagedLeads.reduce((acc, l) => acc + (l.closureProbability || 0), 0) / engagedLeads.length)
        : 0;

    const stats = {
        total: leads.length,
        responses: leads.filter(l => (l as any).interactions?.length > 0).length,
        engaged: engagedLeads.length,
        opportunities: leads.filter(l => l.status === 'NEGOTIATION').length,
        meetings: leads.filter(l => (l as any).interactions?.some((i: any) => i.type === 'MEETING')).length,
        won: leads.filter(l => l.status === 'WON').length
    };

    const responseRate = stats.total > 0 ? Math.round((stats.responses / stats.total) * 100) : 0;

    return (
        <div className="space-y-12 max-w-7xl mx-auto">
            {/* Header com Branding e Ações Principais */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
                <div>
                    <h1 className="text-5xl font-black text-[#0F172A] tracking-tighter">Dashboard Copilot</h1>
                    <p className="text-gray-500 font-bold mt-2 flex items-center gap-2">
                        Olá, <span className="text-blue-600">{(user as any)?.fullName || user?.name || 'Vendedor'}</span>! Você tem <span className="text-red-600">{alerts.length} ações vencidas</span> precisando de atenção.
                    </p>
                </div>
                <div className="flex flex-wrap gap-4 w-full lg:w-auto">
                    <Button 
                        variant="outline" 
                        onClick={() => setIsLeadModalOpen(true)}
                        className="flex-1 lg:flex-none bg-white border-2 border-gray-100 hover:border-gray-200 text-[#0F172A] font-black px-8 py-3 rounded-2xl shadow-sm transition-all"
                    >
                        <Plus size={20} className="mr-2" />
                        Novo Lead
                    </Button>
                    <Button 
                        variant="primary" 
                        onClick={() => navigate('/admin/salespilot/campaigns/new')}
                        className="flex-1 lg:flex-none bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:scale-[1.02] transition-all"
                    >
                        <Rocket size={20} className="mr-2" />
                        Nova Campanha
                    </Button>
                </div>
            </div>

            {/* KPIs Financeiros - Primeira Linha (Destaque) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Valor Potencial */}
                <div className="bg-[#0F172A] rounded-[2.5rem] p-8 text-white shadow-2xl shadow-blue-900/20 flex flex-col justify-between relative group min-h-[160px]">
                    <div className="absolute -right-4 -top-4 w-32 h-32 bg-blue-600/20 rounded-full blur-3xl group-hover:bg-blue-500/30 transition-all pointer-events-none" />
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2 flex items-center gap-1.5">
                                Valor Potencial em Aberto
                                <KPIHint text="Soma de todos os produtos/serviços em negociação ativa no seu pipeline." />
                            </p>
                            <h3 className="text-4xl xl:text-5xl font-black tracking-tighter">
                                {totalPipelineValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}
                            </h3>
                        </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-blue-400 font-bold text-sm">
                        <TrendingUp size={16} />
                        <span>Oportunidades em negociação</span>
                    </div>
                </div>

                {/* Venda Total (Ganho) */}
                <div className="bg-white rounded-[2.5rem] p-8 text-[#0F172A] border-2 border-blue-600 shadow-2xl shadow-blue-500/10 flex flex-col justify-between relative group min-h-[160px]">
                    <div className="absolute -right-4 -top-4 w-32 h-32 bg-blue-600/5 rounded-full blur-3xl group-hover:bg-blue-600/10 transition-all pointer-events-none" />
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-2 flex items-center gap-1.5">
                                Venda Total Realizada
                                <KPIHint text="Soma de todos os leads com status GANHO." />
                            </p>
                            <h3 className="text-4xl xl:text-5xl font-black tracking-tighter text-blue-600">
                                {totalWonValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })}
                            </h3>
                        </div>
                        <div className="bg-blue-600 text-white px-4 py-2 rounded-2xl font-black text-xs shadow-lg shadow-blue-500/30">
                            {stats.won} VENDAS
                        </div>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-gray-400 font-bold text-sm">
                        <Zap size={16} className="text-blue-600 fill-current" />
                        <span>Conversão formalizada</span>
                    </div>
                </div>
            </div>

            {/* KPIs Operacionais - Segunda Linha */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-6">
                <KPICardSmall label="Leads" value={stats.total.toString()} icon={<Users size={16} />} hint="Total de contatos únicos capturados ou importados." />
                <KPICardSmall label="Respostas" value={stats.responses.toString()} subValue={`${responseRate}%`} icon={<MessageSquare size={16} />} color="text-green-600" hint="Leads que interagiram (E-mail/WhatsApp) em relação ao total." />
                <KPICardSmall label="Engajados" value={stats.engaged.toString()} subValue={`${avgClosureScore}%`} icon={<Sparkles size={16} />} color="text-purple-600" hint="Leads com Probabilidade de Fechamento >= 70% detectada pela IA Dumont." />
                <KPICardSmall label="Oportunidades" value={stats.opportunities.toString()} icon={<Target size={16} />} color="text-orange-600" hint="Leads qualificados que avançaram para a etapa de negociação." />
                <KPICardSmall label="Reuniões" value={stats.meetings.toString()} icon={<Calendar size={16} />} color="text-blue-600" hint="Reuniões agendadas ou realizadas confirmadas na timeline." />
            </div>

            {/* Copilot: Ações Recomendadas */}
            <section className="bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-gray-200/50 p-10">
                <div className="flex items-center gap-4 mb-8">
                    <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center">
                        <Brain className="text-purple-600" size={28} />
                    </div>
                    <h2 className="text-2xl font-black text-[#0F172A] uppercase tracking-tight">Copilot: Ações Recomendadas</h2>
                </div>
                
                <div className="space-y-6">
                    {alerts.length > 0 ? alerts.map((alert, idx) => (
                        <div key={idx} className={`flex items-center justify-between p-8 bg-white rounded-[2rem] border ${idx === 0 ? 'border-red-200 bg-red-50/30' : 'border-gray-100'} hover:border-blue-200 transition-all group shadow-sm`}>
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="error" className="text-[8px] animate-pulse">URGENTE</Badge>
                                    <span className="text-[10px] font-black text-gray-400 uppercase">{alert.campaignTitle}</span>
                                </div>
                                <h3 className="font-black text-[#0F172A] text-xl">Ação Vencida: {alert.leadName}</h3>
                                <p className="text-gray-500 font-bold mt-1">Próximo passo: {alert.content}</p>
                                <p className="text-[10px] text-red-500 font-black mt-2 uppercase">
                                    Atrasado desde: {new Date(alert.targetDate).toLocaleString()}
                                </p>
                            </div>
                            <Button 
                                variant="primary" 
                                onClick={() => navigate(`leads/${alert.leadId}`)}
                                className="bg-blue-600 group-hover:bg-blue-700 rounded-2xl px-8 py-6 font-black flex items-center gap-2"
                            >
                                Executar Agora
                                <ArrowRight size={18} />
                            </Button>
                        </div>
                    )) : (
                        <div className="text-center py-10 bg-gray-50 rounded-[2rem] border border-dashed border-gray-200">
                            <Sparkles className="mx-auto text-gray-300 mb-4" size={32} />
                            <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Tudo em dia! Nenhuma ação pendente.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Leads Recentes (Padrão Premium) */}
            <section className="bg-white rounded-[3rem] border border-gray-100 shadow-2xl shadow-gray-200/50 overflow-hidden">
                <div className="p-10 border-b border-gray-50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                            <Users className="text-blue-600" size={24} />
                        </div>
                        <h2 className="text-2xl font-black text-[#0F172A] uppercase tracking-tight">Leads Recentes</h2>
                    </div>
                    <Button 
                        variant="ghost" 
                        onClick={() => navigate('/admin/salespilot/leads')} 
                        className="text-blue-600 font-black uppercase tracking-widest text-xs hover:bg-blue-50"
                    >
                        Ver todos
                    </Button>
                </div>

                <div className="divide-y divide-gray-50">
                    {Array.isArray(leads) && leads.length > 0 ? leads.slice(0, 5).map((lead) => (
                        <div 
                            key={lead.id} 
                            className="p-8 hover:bg-gray-50 transition-colors group cursor-pointer" 
                            onClick={() => navigate(`/admin/salespilot/leads/${lead.id}`)}
                        >
                            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="text-xl font-black text-[#0F172A]">{lead.name}</h3>
                                        <Badge variant={
                                            lead.status === 'WON' ? 'success' : 
                                            lead.status === 'LOST' ? 'error' : 
                                            lead.status === 'NEGOTIATION' ? 'warning' : 'info'
                                        }>
                                            {lead.status}
                                        </Badge>
                                    </div>
                                    <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">
                                        {lead.company || 'Pessoa Física'} • {lead.whatsapp || lead.email || 'Sem contato'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-8 text-center shrink-0">
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Produtos</p>
                                        <p className="text-lg font-black text-[#0F172A]">{lead.products?.length || 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Probabilidade</p>
                                        <p className={`text-lg font-black ${(lead.closureProbability || 0) > 70 ? 'text-green-600' : 'text-orange-600'}`}>
                                            {lead.closureProbability || 0}%
                                        </p>
                                    </div>
                                    <div className="hidden md:block">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">IA Status</p>
                                        <Badge variant="neutral" className="bg-gray-100">
                                            {lead.isAiManaged ? 'MONITORADO' : 'MANUAL'}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-gray-100 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                    <ChevronRight size={24} />
                                </div>
                            </div>
                        </div>
                    )) : (
                        <div className="p-20 text-center space-y-4">
                            <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center mx-auto text-gray-300">
                                <Users size={40} />
                            </div>
                            <h3 className="text-xl font-black text-gray-400">Nenhum lead estratégico</h3>
                            <p className="text-gray-400 font-medium max-w-xs mx-auto">Cadastre novos leads para começar a orquestração de vendas.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Modal de Novo Lead */}
            <Modal
                isOpen={isLeadModalOpen}
                onClose={() => setIsLeadModalOpen(false)}
                title="Novo Lead Estratégico"
                size="md"
            >
                <div className="space-y-4 p-2">
                    <p className="text-gray-500 font-medium">Insira os dados básicos do lead e os produtos em negociação.</p>
                    <div className="space-y-4">
                        <input className="w-full p-4 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="Nome Completo" value={newLead.name} onChange={e => setNewLead({...newLead, name: e.target.value})} />
                        <input className="w-full p-4 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="Empresa" value={newLead.company} onChange={e => setNewLead({...newLead, company: e.target.value})} />
                        <div className="grid grid-cols-2 gap-4">
                            <input 
                                className="w-full p-4 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-blue-500 outline-none font-bold" 
                                placeholder="WhatsApp" 
                                value={newLead.whatsapp} 
                                onChange={e => setNewLead({...newLead, whatsapp: formatWhatsApp(e.target.value)})} 
                            />
                            <input className="w-full p-4 bg-gray-50 rounded-xl border border-gray-100 focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="E-mail" value={newLead.email} onChange={e => setNewLead({...newLead, email: e.target.value})} />
                        </div>
                        
                        <div className="p-6 bg-gray-50 rounded-[2rem] border border-gray-100 space-y-4">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Produtos em Negociação</p>
                            {newLeadProducts.map((p, i) => (
                                <div key={i} className="flex gap-2 items-center">
                                    <div className="flex-1 font-bold text-sm">{p.name}</div>
                                    <div className="font-black text-blue-600">{p.value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</div>
                                    <button onClick={() => setNewLeadProducts(newLeadProducts.filter((_, idx) => idx !== i))} className="text-red-500 text-xs font-black">REMOVER</button>
                                </div>
                            ))}
                            <div className="flex gap-2">
                                <input id="prod-name" className="flex-1 p-3 bg-white rounded-xl border border-gray-100 outline-none text-xs font-bold" placeholder="Nome do Produto" />
                                <input id="prod-val" type="number" className="w-24 p-3 bg-white rounded-xl border border-gray-100 outline-none text-xs font-bold" placeholder="R$" />
                                <Button size="sm" variant="outline" className="rounded-xl font-black" onClick={() => {
                                    const name = (document.getElementById('prod-name') as HTMLInputElement).value;
                                    const val = Number((document.getElementById('prod-val') as HTMLInputElement).value);
                                    if(name && val) {
                                        setNewLeadProducts([...newLeadProducts, { name, value: val }]);
                                        (document.getElementById('prod-name') as HTMLInputElement).value = '';
                                        (document.getElementById('prod-val') as HTMLInputElement).value = '';
                                    }
                                }}>ADD</Button>
                            </div>
                        </div>

                        <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-black text-xs">
                                    {user?.name?.substring(0, 1) || 'U'}
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-blue-600 uppercase">Vendedor Responsável</p>
                                    <p className="text-sm font-bold text-[#0F172A]">{(user as any)?.fullName || user?.name || 'Vendedor'}</p>
                                </div>
                            </div>
                            <Badge variant="info">AUTOMÁTICO</Badge>
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 mt-8">
                        <Button variant="outline" onClick={() => setIsLeadModalOpen(false)} className="rounded-xl font-bold">Cancelar</Button>
                        <Button variant="primary" onClick={handleSaveLead} className="bg-blue-600 rounded-xl font-black px-8 shadow-lg shadow-blue-500/20">Salvar Lead</Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

const KPIHint = ({ text }: { text: string }) => (
    <div className="group relative inline-block">
        <HelpCircle size={12} className="text-blue-500 hover:text-blue-600 cursor-help transition-colors" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-48 p-3 bg-[#0F172A] text-white text-[10px] font-bold rounded-xl shadow-2xl border border-white/10 z-50 animate-in fade-in zoom-in duration-200 backdrop-blur-md">
            {text}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-[#0F172A]" />
        </div>
    </div>
);

const KPICardSmall = ({ label, value, subValue, icon, color = 'text-[#0F172A]', hint }: { label: string, value: string, subValue?: string, icon: React.ReactNode, color?: string, hint: string }) => (
    <div className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-xl shadow-gray-200/40 flex flex-col justify-center items-center text-center group hover:scale-105 transition-all">
        <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center mb-3 group-hover:bg-blue-50 transition-colors">
            <div className={color}>{icon}</div>
        </div>
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1 justify-center">
            {label}
            <KPIHint text={hint} />
        </p>
        <div className="flex items-baseline gap-1 overflow-hidden w-full justify-center">
            <p className={`text-xl xl:text-2xl font-black truncate ${color}`}>{value}</p>
            {subValue && <span className="text-[9px] font-bold text-gray-400 shrink-0">({subValue})</span>}
        </div>
    </div>
);
