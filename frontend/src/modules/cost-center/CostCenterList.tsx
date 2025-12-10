import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../core/ui/PageHeader';
import { Section } from '../../core/ui/Section';
import { DataTable } from '../../core/ui/DataTable';
import type { ColumnDef } from '../../core/ui/DataTable';
import { Input } from '../../core/ui/Input';
import { Select } from '../../core/ui/Select';
import { CostCenterApi } from './api/cost-center.api';
import type { CostCenter } from './types';
import { CostCenterForm } from './CostCenterForm';

export const CostCenterList: React.FC = () => {
    const { t } = useTranslation('costCenter');
    const [items, setItems] = useState<CostCenter[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [limit] = useState(10);

    // Filters
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await CostCenterApi.findAll(page, limit, search, statusFilter);
            setItems(res.items);
            setTotal(res.meta.total);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [page, limit, search, statusFilter]);

    const handleCreate = () => {
        setSelectedId(null);
        setIsModalOpen(true);
    };

    const handleEdit = (id: string) => {
        setSelectedId(id);
        setIsModalOpen(true);
    };

    const handleStatusToggle = async (id: string, currentStatus: boolean) => {
        if (!confirm('Are you sure you want to change status?')) return;
        try {
            await CostCenterApi.setStatus(id, !currentStatus);
            fetchData();
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const columns: ColumnDef<CostCenter>[] = [
        {
            header: t('list.code'),
            accessorKey: 'code' as keyof CostCenter,
        },
        {
            header: t('list.name'),
            accessorKey: 'name' as keyof CostCenter,
            cell: (row: CostCenter) => (
                <div>
                    <div className="font-medium">{row.name}</div>
                    {row.description && <div className="text-xs text-gray-500">{row.description}</div>}
                </div>
            )
        },
        {
            header: t('list.status'),
            accessorKey: 'isActive' as keyof CostCenter,
            cell: (row: CostCenter) => (
                <span className={`px-2 py-1 rounded text-xs font-semibold ${row.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {row.isActive ? t('status.active') : t('status.inactive')}
                </span>
            )
        },
        {
            header: t('list.createdAt'),
            accessorKey: 'createdAt' as keyof CostCenter,
            cell: (row: CostCenter) => new Date(row.createdAt).toLocaleDateString()
        },
        {
            header: t('list.actions'),
            // id: 'actions', 
            // Generic DataTable might not support 'id' if strictly typed to T keys without accessorKey. 
            // We use accessorKey for 'id' to satisfy types if needed, or just leave it blank if DataTable supports it.
            // Looking at DataTable def: accessorKey?: keyof T. If undefined, it falls through.
            // But we need to match ColumnDef<T>.
            // Let's use 'id' as accessorKey since it exists on CostCenter, though we don't display it directly.
            accessorKey: 'id' as keyof CostCenter,
            cell: (row: CostCenter) => (
                <div className="flex gap-2">
                    <button
                        onClick={() => handleEdit(row.id)}
                        className="text-blue-600 hover:underline text-sm"
                    >
                        {t('actions.edit')}
                    </button>
                    <button
                        onClick={() => handleStatusToggle(row.id, row.isActive)}
                        className="text-gray-600 hover:underline text-sm"
                    >
                        {row.isActive ? t('actions.inactivate') : t('actions.activate')}
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title')}
                subtitle={t('subtitle')}
                action={
                    <button
                        onClick={handleCreate}
                        className="px-4 py-2 text-white rounded shadow transition-colors"
                        style={{ backgroundColor: 'var(--primary-color)' }}
                    >
                        {t('actions.new')}
                    </button>
                }
            />

            <Section title={t('list.actions')}>
                <div className="flex gap-4 mb-4 items-end">
                    <div className="w-64">
                        <Input
                            placeholder="Search code or name..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        />
                    </div>
                    <div className="w-48">
                        <Select
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                            options={[
                                { value: 'all', label: t('status.all') },
                                { value: 'true', label: t('status.active') },
                                { value: 'false', label: t('status.inactive') },
                            ]}
                        />
                    </div>
                </div>

                <DataTable
                    data={items}
                    columns={columns}
                    loading={loading}
                    pagination={{
                        page,
                        total,
                        limit,
                        onNext: () => setPage(p => p + 1),
                        onPrev: () => setPage(p => Math.max(1, p - 1)),
                    }}
                    keyExtractor={(item) => item.id}
                />
            </Section>

            <CostCenterForm
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => { fetchData(); }}
                costCenterId={selectedId}
            />
        </div>
    );
};
