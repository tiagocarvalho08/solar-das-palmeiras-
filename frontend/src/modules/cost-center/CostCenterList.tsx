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
import { Badge } from '../../core/ui/Badge';
import { Button } from '../../core/ui/Button';
import { ConfirmDialog } from '../../core/ui/ConfirmDialog';
import { useToast } from '../../core/ui/toast';
import { Pencil, Power, Ban } from 'lucide-react';

export const CostCenterList: React.FC = () => {
    const { t } = useTranslation('costCenter');
    const { success, error } = useToast();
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

    // Confirm Dialog
    const [confirmConfig, setConfirmConfig] = useState<{
        isOpen: boolean;
        title: string;
        description: string;
        action: () => void;
    }>({
        isOpen: false,
        title: '',
        description: '',
        action: () => { },
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await CostCenterApi.findAll(page, limit, search, statusFilter);
            setItems(res.items);
            setTotal(res.meta.total);
        } catch (err) {
            console.error(err);
            error('Failed to load cost centers');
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

    const handleStatusToggle = (id: string, currentStatus: boolean) => {
        setConfirmConfig({
            isOpen: true,
            title: t('messages.confirmChangeTitle'),
            description: t('messages.confirmChangeMessage'),
            action: async () => {
                try {
                    await CostCenterApi.setStatus(id, !currentStatus);
                    fetchData();
                    success(t('messages.statusSuccess'));
                } catch (err) {
                    console.error(err);
                    error('Failed to update status');
                }
            }
        });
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
                <Badge variant={row.isActive ? 'success' : 'error'} size="sm">
                    {row.isActive ? t('status.active') : t('status.inactive')}
                </Badge>
            )
        },
        {
            header: t('list.createdAt'),
            accessorKey: 'createdAt' as keyof CostCenter,
            cell: (row: CostCenter) => new Date(row.createdAt).toLocaleDateString()
        },
        {
            header: t('list.actions'),
            accessorKey: 'id' as keyof CostCenter,
            cell: (row: CostCenter) => (
                <div className="flex gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(row.id)}
                        title={t('actions.edit')}
                    >
                        <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusToggle(row.id, row.isActive)}
                        title={row.isActive ? t('actions.inactivate') : t('actions.activate')}
                        className={row.isActive ? "text-red-600 hover:text-red-700 hover:bg-red-50" : "text-green-600 hover:text-green-700 hover:bg-green-50"}
                    >
                        {row.isActive ? <Ban className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                    </Button>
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
                    <Button
                        onClick={handleCreate}
                        variant="primary"
                    >
                        {t('actions.new')}
                    </Button>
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

            <ConfirmDialog
                isOpen={confirmConfig.isOpen}
                title={confirmConfig.title}
                description={confirmConfig.description}
                onConfirm={confirmConfig.action}
                onCancel={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
            />
        </div>
    );
};
