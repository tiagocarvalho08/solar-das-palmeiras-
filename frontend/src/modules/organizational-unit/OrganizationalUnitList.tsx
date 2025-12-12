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

export const OrganizationalUnitList: React.FC = () => {
    const { t } = useTranslation('organizationalUnit');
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

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await OrganizationalUnitApi.findAll(page, limit, search);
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
    }, [page, limit, search]);

    const handleCreate = () => {
        setSelectedId(null);
        setIsModalOpen(true);
    };

    const handleEdit = (id: string) => {
        setSelectedId(id);
        setIsModalOpen(true);
    };

    const handleDelete = async (id: string) => {
        if (!confirm(t('messages.confirmDelete'))) return;
        try {
            await OrganizationalUnitApi.remove(id);
            fetchData();
        } catch (err) {
            alert('Failed to delete');
        }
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
            accessorKey: 'costCenterId' as keyof OrganizationalUnit, // Displaying ID or Object? Backend returns object. 
            // We need custom cell for relation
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
                    <button
                        onClick={() => handleEdit(row.id)}
                        className="text-blue-600 hover:underline text-sm"
                    >
                        {t('actions.edit', { defaultValue: 'Edit' })}
                    </button>
                    <button
                        onClick={() => handleDelete(row.id)}
                        className="text-red-600 hover:underline text-sm"
                    >
                        {t('actions.delete', { defaultValue: 'Delete' })}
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
                        {t('actions.new', { defaultValue: 'New Unit' })}
                    </button>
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
        </div>
    );
};
