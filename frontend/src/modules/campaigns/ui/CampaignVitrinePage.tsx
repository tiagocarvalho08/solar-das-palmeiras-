import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Trophy, Users, Search, SearchX } from 'lucide-react';
import { campaignsApi } from '../api/campaignsApi';
import type { Campaign } from '../api/campaignsApi';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { differenceInDays } from 'date-fns';

interface VitrineCampaign extends Campaign {
    participantsCount: number;
    targetProgress: number; // Percentual 0 a 100
}

export const CampaignVitrinePage = () => {
    const { t } = useTranslation(['campaigns', 'common']);
    const navigate = useNavigate();

    const [campaigns, setCampaigns] = useState<VitrineCampaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');

    const fetchVitrine = async () => {
        setLoading(true);
        try {
            const params: any = { limit: 50 }; // Buscando as ultimas 50
            if (searchQuery) params.q = searchQuery;
            if (statusFilter !== 'ALL') params.status = statusFilter;

            const response = await campaignsApi.getVitrine(params);
            setCampaigns(response.data);
        } catch (error) {
            console.error('Erro ao buscar vitrine', error);
            toast.error(t('common:errors.unexpected'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchVitrine();
        }, 500);
        return () => clearTimeout(timeout);
    }, [searchQuery, statusFilter]);

    const getStatusConfig = (status: string) => {
        switch (status) {
            case 'Em negociação':
            case 'Contratado':
            case 'Em preparação':
                return { label: 'Em breve', color: 'bg-blue-500 text-white' };
            case 'Em andamento':
            case 'Em premiação':
                return { label: 'Ativa', color: 'bg-green-500 text-white' };
            case 'Finalizado':
                return { label: 'Encerrada', color: 'bg-gray-600 text-white' };
            default:
                return { label: status, color: 'bg-gray-400 text-white' };
        }
    };

    const calculateDaysString = (campaign: VitrineCampaign) => {
        const today = new Date();
        const start = new Date(campaign.startDate);
        const end = new Date(campaign.endDate);

        if (today < start) {
            const diff = differenceInDays(start, today);
            return { text: `Inicia em ${diff} dias`, color: 'text-blue-500' };
        } else if (today > end) {
            const diff = differenceInDays(today, end);
            return { text: `Encerrada há ${diff} dias`, color: 'text-gray-500' };
        } else {
            const diff = differenceInDays(end, today);
            return { text: `${diff} dias restantes`, color: 'text-orange-500' };
        }
    };

    return (
        <div className="flex flex-col h-full bg-[var(--background-color)]">

            {/* Header da Vitrine */}
            <div className="bg-[var(--secondary-color)] shadow-sm sticky top-0 z-10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold font-title text-[var(--text-main)]">Vitrine de Campanhas</h1>
                    <span className="bg-green-100 text-green-700 font-medium text-xs px-2.5 py-0.5 rounded-full border border-green-200">
                        {campaigns.length} campanhas
                    </span>
                </div>

                <div className="flex gap-3">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Buscar campanha..."
                            className="pl-10 pr-4 py-2 bg-[var(--input-bg-color)] border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] w-64 text-[var(--text-main)]"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <select
                        className="px-4 py-2 bg-[var(--input-bg-color)] border border-gray-200 rounded-lg text-sm text-[var(--text-main)] outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">Status</option>
                        <option value="Em andamento">Ativas</option>
                        <option value="Em preparação">Em Breve</option>
                        <option value="Finalizado">Encerradas</option>
                    </select>
                </div>
            </div>

            {/* Grid Area */}
            <div className="flex-1 p-6 overflow-y-auto w-full max-w-7xl mx-auto">
                {loading ? (
                    <div className="flex justify-center mt-20">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                        <SearchX className="h-12 w-12 mb-4 text-gray-300" />
                        <p className="font-medium text-[var(--text-main)]">Nenhuma campanha encontrada.</p>
                        <p className="text-sm">Tente redefinir seus filtros ou termo de busca.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {campaigns.map((campaign) => {
                            const statusBadge = getStatusConfig(campaign.status);
                            const daysInfo = calculateDaysString(campaign);

                            return (
                                <div key={campaign.id} className="group bg-[var(--secondary-color)] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300 border border-gray-100 flex flex-col">
                                    {/* Capa */}
                                    <div className="relative h-40 bg-gray-200">
                                        {/* Fallback de imagem simulando as divs da referência, usar o logoFileId na URL futuramente */}
                                        <div
                                            className="absolute inset-0 bg-cover bg-center"
                                            style={{
                                                backgroundImage: campaign.logoFileId ? `url(/api/v1/drive/download/${campaign.logoFileId})` : 'none',
                                                backgroundColor: campaign.color1 || 'var(--primary-color)',
                                                opacity: 0.9
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors duration-300" />
                                        <div className="absolute top-3 left-3">
                                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${statusBadge.color}`}>
                                                {statusBadge.label}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Conteúdo */}
                                    <div className="p-5 flex-1 flex flex-col">
                                        <h3 className="font-bold text-lg text-[var(--text-main)] mb-4 line-clamp-2">
                                            {campaign.name}
                                        </h3>

                                        <div className="grid grid-cols-3 gap-2 mb-4 text-sm">
                                            <div>
                                                <p className="text-[var(--text-secondary)] text-xs mb-1">Participantes</p>
                                                <p className="font-semibold text-[var(--text-main)] text-sm">{campaign.participantsCount}</p>
                                            </div>
                                            <div>
                                                <p className="text-[var(--text-secondary)] text-xs mb-1">Início</p>
                                                <p className="font-semibold text-[var(--text-main)] text-sm whitespace-nowrap">
                                                    {new Date(campaign.startDate).toLocaleDateString('pt-BR')}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[var(--text-secondary)] text-xs mb-1">Fim</p>
                                                <p className="font-semibold text-[var(--text-main)] text-sm whitespace-nowrap">
                                                    {new Date(campaign.endDate).toLocaleDateString('pt-BR')}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Status temporal */}
                                        <div className="flex items-center gap-1.5 mb-5 text-xs font-medium">
                                            <Clock className={`h-3.5 w-3.5 ${daysInfo.color}`} />
                                            <span className={daysInfo.color}>{daysInfo.text}</span>
                                        </div>

                                        {/* Progresso Meta */}
                                        <div className="mt-auto">
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-xs font-medium text-[var(--text-secondary)]">Meta atingida</span>
                                                <span
                                                    className="font-bold text-sm"
                                                    style={{ color: campaign.color1 || 'var(--primary-color)' }}
                                                >
                                                    {Math.min(campaign.targetProgress, 100).toFixed(0)}%
                                                </span>
                                            </div>
                                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                                                <div
                                                    className="h-1.5 rounded-full transition-all duration-1000"
                                                    style={{
                                                        width: `${Math.min(campaign.targetProgress, 100)}%`,
                                                        backgroundColor: campaign.color1 || 'var(--primary-color)'
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Rodapé Interno (Botões Rápidos) */}
                                    <div className="border-t border-gray-100 p-3 flex gap-2 justify-between bg-gray-50/50">
                                        <button
                                            onClick={() => navigate(`/campaigns/${campaign.id}/ranking`)}
                                            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                                        >
                                            <Trophy className="h-3.5 w-3.5" /> Ranking
                                        </button>
                                        <button
                                            onClick={() => navigate(`/campaigns/${campaign.id}/participants`)}
                                            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                                        >
                                            <Users className="h-3.5 w-3.5" /> Participantes
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};
