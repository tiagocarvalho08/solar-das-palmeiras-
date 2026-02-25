import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { History, RotateCcw, Eye, CheckCircle, Circle } from 'lucide-react';
import {
    Button,
    DataTable,
    useToast,
    PageHeader,
} from '../../../core/ui';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { campaignsApi } from '../api/campaignsApi';
import type { GoalImport } from '../api/campaignsApi';

import { GoalImportModal } from './GoalImportModal';

interface GoalImportHistoryProps {
    campaignId: string;
    onViewGoals: (importId: string) => void;
    onBack: () => void;
}

export const GoalImportHistory: React.FC<GoalImportHistoryProps> = ({
    campaignId,
    onViewGoals,
    onBack,
}) => {
    const { t } = useTranslation(['campaigns', 'common']);
    const { success, error } = useToast();

    const [imports, setImports] = useState<GoalImport[]>([]);
    const [loading, setLoading] = useState(true);
    const [restoring, setRestoring] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const limit = 10;

    useEffect(() => {
        fetchImports();
    }, [campaignId, page]);

    const fetchImports = async () => {
        setLoading(true);
        try {
            const result = await campaignsApi.getGoalImports(campaignId, { page, limit });
            setImports(result.data);
            setTotal(result.meta.total);
        } catch (err) {
            error(t('campaigns:goals.errors.fetchImports'));
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async (importId: string) => {
        setRestoring(importId);
        try {
            await campaignsApi.restoreGoalImport(campaignId, importId);
            success(t('campaigns:goals.success.restore'));
            fetchImports();
        } catch (err: any) {
            const msg = err?.response?.data?.message || t('campaigns:goals.errors.restoreFailed');
            error(msg);
        } finally {
            setRestoring(null);
        }
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const columns: ColumnDef<GoalImport>[] = [
        {
            header: t('campaigns:goals.columns.version'),
            cell: (row) => (
                <span className="font-mono font-semibold text-sm">v{row.version}</span>
            ),
        },
        {
            header: t('campaigns:goals.columns.groupType'),
            accessorKey: 'groupType',
        },
        {
            header: t('campaigns:goals.columns.goalType'),
            accessorKey: 'goalType',
        },
        {
            header: t('campaigns:goals.columns.status'),
            cell: (row) => (
                row.isActive ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <CheckCircle size={12} /> {t('campaigns:goals.active')}
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                        <Circle size={12} /> {t('campaigns:goals.inactive')}
                    </span>
                )
            ),
        },
        {
            header: t('campaigns:goals.columns.totalRecords'),
            accessorKey: 'totalRecords',
        },
        {
            header: t('campaigns:goals.columns.fileName'),
            cell: (row) => (
                <span className="text-sm text-gray-500 truncate max-w-[200px] block" title={row.fileName}>
                    {row.fileName}
                </span>
            ),
        },
        {
            header: t('campaigns:goals.columns.importedBy'),
            accessorKey: 'importedByName',
        },
        {
            header: t('campaigns:goals.columns.importedAt'),
            cell: (row) => (
                <span className="text-sm text-gray-500">{formatDate(row.createdAt)}</span>
            ),
        },
        {
            header: t('common:actions'),
            stickyRight: true,
            cell: (row) => (
                <div className="flex items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e: React.MouseEvent) => { e.stopPropagation(); onViewGoals(row.id); }}
                        title={t('campaigns:goals.viewGoals')}
                    >
                        <Eye size={14} />
                    </Button>
                    {!row.isActive && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleRestore(row.id); }}
                            loading={restoring === row.id}
                            disabled={restoring !== null}
                            title={t('campaigns:goals.restore')}
                        >
                            <RotateCcw size={14} />
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <PageHeader
                title={t('campaigns:goals.historyTitle')}
                onBack={onBack}
                action={
                    <Button onClick={() => setIsModalOpen(true)}>
                        <CheckCircle size={16} className="mr-2" />
                        {t('campaigns:goals.newImport')}
                    </Button>
                }
            />

            {!loading && imports.length === 0 ? (
                <div className="p-12 border-2 border-dashed border-gray-200 rounded-xl text-center bg-gray-50">
                    <History size={48} className="mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-500 mb-6">{t('campaigns:goals.noImports')}</p>
                    <Button variant="outline" onClick={() => setIsModalOpen(true)}>
                        {t('campaigns:goals.newImport')}
                    </Button>
                </div>
            ) : (
                <DataTable<GoalImport>
                    data={imports}
                    columns={columns}
                    keyExtractor={(item) => item.id}
                    loading={loading}
                    pagination={{
                        page,
                        total,
                        limit,
                        onNext: () => setPage((p) => p + 1),
                        onPrev: () => setPage((p) => Math.max(1, p - 1)),
                    }}
                />
            )}

            <GoalImportModal
                campaignId={campaignId}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={fetchImports}
            />
        </div>
    );
};
