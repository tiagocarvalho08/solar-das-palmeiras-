import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../core/ui/PageHeader';
import { Section } from '../../core/ui/Section';
import { DataTable } from '../../core/ui/DataTable';
import type { ColumnDef } from '../../core/ui/DataTable';
import { Input } from '../../core/ui/Input';
import { OrganizationalUnitApi } from './api/organizational-unit.api';
import type { OrganizationalUnit } from './types';
import { OrganizationalUnitForm } from './OrganizationalUnitForm';
import { Button } from '../../core/ui/Button';
import { ConfirmDialog } from '../../core/ui/ConfirmDialog';
import { useToast } from '../../core/ui/toast';
import { Pencil, Trash2 } from 'lucide-react';

export const OrganizationalUnitList: React.FC = () => {
    const { t } = useTranslation('organizationalUnit');
    const { success, error } = useToast();
    const [items, setItems] = useState<OrganizationalUnit[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [limit] = useState(10);

    // Filters
    const [search, setSearch] = useState('');

    // Modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // Confirm Dialog
    const [confirmConfig, setConfirmConfig] = useState<{
        isOpen: boolean;
        title: string;
        description: string;
        variant: 'danger' | 'primary';
        action: () => void;
    }>({
        isOpen: false,
        title: '',
        description: '',
        variant: 'primary',
        action: () => { },
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await OrganizationalUnitApi.findAll(page, limit, search);
            setItems(res.items);
            setTotal(res.meta.total);
        } catch (err) {
            console.error(err);
            error('Failed to load organizational units');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [page, limit, search]);

    const handleCreate = () => {
        setSelectedId(null);
        setIsModalOpen(true);
    };

    const handleEdit = (id: string) => {
        setSelectedId(id);
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        setConfirmConfig({
            isOpen: true,
            title: t('actions.delete'),
            description: t('messages.confirmDelete'),
            variant: 'danger',
            action: async () => {
                try {
                    await OrganizationalUnitApi.remove(id);
                    fetchData();
                    success(t('messages.successDelete'));
                } catch (err) {
                    console.error(err);
                    error('Failed to delete');
                }
            }
        });
    };

    const columns: ColumnDef<OrganizationalUnit>[] = [
        {
            header: t('list.code'),
            accessorKey: 'code' as keyof OrganizationalUnit,
        },
        {
            header: t('list.name'),
            accessorKey: 'name' as keyof OrganizationalUnit,
        },
        {
            header: t('list.acronym'),
            accessorKey: 'acronym' as keyof OrganizationalUnit,
        },
        {
            header: t('list.costCenter'),
            accessorKey: 'costCenterId' as keyof OrganizationalUnit,
            cell: (row) => row.costCenter ? `${row.costCenter.code} - ${row.costCenter.name}` : '-'
        },
        {
            header: t('list.parent'),
            accessorKey: 'parentId' as keyof OrganizationalUnit,
            cell: (row) => row.parent ? `${row.parent.code} - ${row.parent.name}` : '-'
        },
        {
            header: t('list.validity'),
            accessorKey: 'startDate' as keyof OrganizationalUnit,
            cell: (row) => {
                const start = new Date(row.startDate).toLocaleDateString();
                const end = row.endDate ? new Date(row.endDate).toLocaleDateString() : '...';
                return `${start} - ${end}`;
            }
        },
        {
            header: t('list.actions'),
            accessorKey: 'id' as keyof OrganizationalUnit,
            cell: (row) => (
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
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDelete(row.id)}
                        title={t('actions.delete')}
                    >
                        <Trash2 className="w-4 h-4" />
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
                        {t('actions.new', { defaultValue: 'New Unit' })}
                    </Button>
                }
            />

            <Section title={t('list.actions', { defaultValue: 'Filters' })}>
                <div className="flex gap-4 mb-4 items-end">
                    <div className="w-64">
                        <Input
                            placeholder="Search code, name, acronym..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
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

            <OrganizationalUnitForm
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={() => { fetchData(); }}
                orgUnitId={selectedId}
            />

            <ConfirmDialog
                isOpen={confirmConfig.isOpen}
                title={confirmConfig.title}
                description={confirmConfig.description}
                variant={confirmConfig.variant}
                confirmLabel={t('actions.confirm')}
                cancelLabel={t('actions.cancel')}
                onConfirm={confirmConfig.action}
                onCancel={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
            />
        </div>
    );
};
