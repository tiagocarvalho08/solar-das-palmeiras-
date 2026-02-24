import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Edit2, Trash2, Eye } from 'lucide-react';
import {
    Button,
    DataTable,
    Input,
    PageHeader,
    Badge,
    ConfirmDialog,
    useToast
} from '../../../core/ui';
import { campaignsApi, CampaignStatus } from '../api/campaignsApi';
import type { Campaign } from '../api/campaignsApi';
import type { ColumnDef } from '../../../core/ui/DataTable';

export const CampaignList: React.FC = () => {
    const { t } = useTranslation(['campaigns', 'common']);
    const navigate = useNavigate();
    const { success, error } = useToast();

    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<Campaign[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');

    const [deleteId, setDeleteId] = useState<string | null>(null);

    const fetchCampaigns = async () => {
        setLoading(true);
        try {
            const response = await campaignsApi.getAll({
                page,
                limit,
                q: search,
                status: statusFilter || undefined
            });
            setData(response.data);
            setTotal(response.meta.total);
        } catch (err: any) {
            const msg = err?.response?.data?.message || t('campaigns:errors.fetch');
            error(msg);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, [page, statusFilter]);

    // Handle search debouncing
    useEffect(() => {
        const timer = setTimeout(() => {
            if (page === 1) fetchCampaigns();
            else setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const handleDelete = async () => {
        if (!deleteId) return;
        try {
            await campaignsApi.remove(deleteId);
            success(t('campaigns:success.delete'));
            setDeleteId(null);
            fetchCampaigns();
        } catch (err: any) {
            const msg = err?.response?.data?.message || t('campaigns:errors.delete');
            error(msg);
        }
    };

    const getStatusColor = (status: CampaignStatus) => {
        switch (status) {
            case 'Em negociação': return 'blue';
            case 'Contratado': return 'indigo';
            case 'Em preparação': return 'yellow';
            case 'Em andamento': return 'green';
            case 'Em premiação': return 'purple';
            case 'Finalizado': return 'gray';
            default: return 'gray';
        }
    };

    const columns: ColumnDef<Campaign>[] = [
        {
            header: t('campaigns:fields.name'),
            accessorKey: 'name',
            cell: (row) => (
                <div className="flex flex-col">
                    <span className="font-semibold">{row.name}</span>
                    <span className="text-xs text-gray-500 truncate max-w-xs">{row.description}</span>
                </div>
            )
        },
        {
            header: t('campaigns:fields.status'),
            accessorKey: 'status',
            cell: (row) => (
                <Badge variant={getStatusColor(row.status) as any}>
                    {row.status}
                </Badge>
            )
        },
        {
            header: t('campaigns:fields.type'),
            accessorKey: 'type',
        },
        {
            header: t('campaigns:fields.startDate'),
            cell: (row) => new Date(row.startDate).toLocaleDateString()
        },
        {
            header: t('campaigns:fields.endDate'),
            cell: (row) => new Date(row.endDate).toLocaleDateString()
        },
        {
            header: t('common:actions'),
            className: 'text-right',
            stickyRight: true,
            cell: (row) => (
                <div className="flex justify-end gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/campaigns/${row.id}`)}
                        title={t('common:view')}
                    >
                        <Eye size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/campaigns/${row.id}/edit`)}
                        title={t('common:edit')}
                    >
                        <Edit2 size={16} />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteId(row.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        title={t('common:delete')}
                    >
                        <Trash2 size={16} />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6 bg-gray-50/50 min-h-full">
            <PageHeader
                title={t('campaigns:title')}
                subtitle={t('campaigns:description')}
                action={
                    <Button onClick={() => navigate('/campaigns/new')}>
                        <Plus size={18} className="mr-2" />
                        {t('campaigns:new')}
                    </Button>
                }
            />

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <Input
                        placeholder={t('campaigns:searchPlaceholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                    <select
                        className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">{t('campaigns:filters.allStatus')}</option>
                        {Object.values(CampaignStatus).map(s => (
                            <option key={s} value={s}>{s}</option>
                        ))}
                    </select>
                </div>
            </div>

            <DataTable
                data={data}
                columns={columns}
                keyExtractor={(item) => item.id}
                loading={loading}
                emptyMessage={t('campaigns:noCampaigns')}
                pagination={{
                    page,
                    total,
                    limit,
                    onNext: () => setPage(p => p + 1),
                    onPrev: () => setPage(p => p - 1)
                }}
            />

            <ConfirmDialog
                isOpen={!!deleteId}
                title={t('campaigns:deleteConfirmTitle')}
                description={t('campaigns:deleteConfirmMessage')}
                onConfirm={handleDelete}
                onCancel={() => setDeleteId(null)}
                variant="danger"
            />
        </div>
    );
};
