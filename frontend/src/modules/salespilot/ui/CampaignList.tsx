import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { Users, Target, MousePointer2, TrendingUp, Plus, ChevronRight, BarChart3, Loader2 } from 'lucide-react';
import { salespilotApi } from '../api/salespilotApi';

export const CampaignList: React.FC = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = React.useState<any[]>([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        const load = async () => {
            try {
                const data = await salespilotApi.getCampaigns();
                setCampaigns(data);
            } catch (err) {
                console.error('Erro ao carregar campanhas:', err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    if (loading) return (
        <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
            <Loader2 className="text-blue-600 animate-spin" size={48} />
            <p className="text-gray-400 font-black uppercase tracking-widest text-sm">Sincronizando Estratégias...</p>
        </div>
    );

    return (
        <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700">
            {/* Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-5xl font-black text-[#0F172A] tracking-tighter">Campanhas IA</h1>
                    <p className="text-gray-500 font-bold mt-2">Gerencie e monitore o desempenho das suas réguas automatizadas.</p>
                </div>
                <Button 
                    variant="primary" 
                    onClick={() => navigate('/admin/salespilot/campaigns/new')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-4 rounded-2xl shadow-xl shadow-blue-500/20 transform hover:scale-[1.02] transition-all flex items-center gap-2"
                >
                    <Plus size={20} />
                    Nova Campanha IA
                </Button>
            </div>

            {/* Grid de KPIs Gerais (Estilo Premium) */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <KPICard icon={<Users className="text-blue-600" />} label="Leads Impactados" value="0" delta="0%" />
                <KPICard icon={<Target className="text-purple-600" />} label="Taxa de Abertura" value="0%" delta="0%" />
                <KPICard icon={<MousePointer2 className="text-orange-600" />} label="Taxa de Cliques" value="0%" delta="0%" />
                <KPICard icon={<TrendingUp className="text-green-600" />} label="Conversão" value="0%" delta="0%" />
            </div>

            {/* Listagem de Campanhas */}
            <div className="bg-white rounded-[3rem] border border-gray-100 shadow-2xl shadow-gray-200/50 overflow-hidden">
                <div className="p-10 border-b border-gray-50 flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                        <BarChart3 className="text-blue-600" size={24} />
                    </div>
                    <h2 className="text-2xl font-black text-[#0F172A] uppercase tracking-tight">Atividade Recente</h2>
                </div>
                <div className="divide-y divide-gray-50">
                    {Array.isArray(campaigns) && campaigns.length > 0 ? campaigns.map((camp) => (
                        <div key={camp.id} className="p-8 hover:bg-gray-50 transition-colors group cursor-pointer" onClick={() => navigate(`/admin/salespilot/campaigns/${camp.id}`)}>
                            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="text-xl font-black text-[#0F172A]">{camp.name || camp.title}</h3>
                                        <Badge variant={camp.isActive ? 'success' : 'neutral'}>
                                            {camp.isActive ? 'ATIVA' : 'INATIVA'}
                                        </Badge>
                                    </div>
                                    <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">
                                        Criada em {new Date(camp.createdAt).toLocaleDateString()}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center shrink-0">
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Passos</p>
                                        <p className="text-lg font-black text-[#0F172A]">{camp.steps?.length || 0}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Leads</p>
                                        <p className="text-lg font-black text-blue-600">0</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Respostas</p>
                                        <p className="text-lg font-black text-green-600">0%</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Conv.</p>
                                        <p className="text-lg font-black text-orange-600">0%</p>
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
                                <Target size={40} />
                            </div>
                            <h3 className="text-xl font-black text-gray-400">Nenhuma campanha ativa</h3>
                            <p className="text-gray-400 font-medium max-w-xs mx-auto">Comece criando sua primeira régua assistida pela inteligência do Dumont.</p>
                            <Button variant="outline" onClick={() => navigate('/admin/salespilot/campaigns/new')} className="mt-4 rounded-xl font-black">Criar Minha Primeira Régua</Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const KPICard = ({ icon, label, value, delta }: { icon: React.ReactNode, label: string, value: string, delta: string }) => (
    <div className="bg-white rounded-[2rem] p-8 border border-gray-100 shadow-xl shadow-gray-200/40 relative overflow-hidden group hover:scale-[1.02] transition-all">
        <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center">
                {icon}
            </div>
            <span className={`text-xs font-black px-2 py-1 rounded-lg ${delta.startsWith('+') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {delta}
            </span>
        </div>
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-3xl font-black text-[#0F172A]">{value}</p>
    </div>
);
