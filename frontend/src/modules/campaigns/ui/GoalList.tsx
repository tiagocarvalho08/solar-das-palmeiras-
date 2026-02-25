import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import {
    Button,
    DataTable,
    useToast,
} from '../../../core/ui';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { campaignsApi } from '../api/campaignsApi';
import type { Goal } from '../api/campaignsApi';

interface GoalListProps {
    campaignId: string;
    importId: string;
    onBack: () => void;
}

export const GoalList: React.FC<GoalListProps> = ({
    campaignId,
    importId,
    onBack,
}) => {
    const { t } = useTranslation(['campaigns', 'common']);
    const { error } = useToast();

    const [goals, setGoals] = useState<Goal[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const limit = 20;
    const [meta, setMeta] = useState<any>(null);

    useEffect(() => {
        fetchGoals();
    }, [importId, page]);

    const fetchGoals = async () => {
        setLoading(true);
        try {
            const result = await campaignsApi.getGoalsByImport(campaignId, importId, { page, limit });
            setGoals(result.data);
            setTotal(result.meta.total);
            setMeta(result.meta);
        } catch (err) {
            error(t('campaigns:goals.errors.fetchGoals'));
        } finally {
            setLoading(false);
        }
    };

    const columns: ColumnDef<Goal>[] = [
        {
            header: t('campaigns:goals.columns.participantCode'),
            cell: (row) => (
                <span className="font-mono text-sm">{row.participantCode}</span>
            ),
        },
        {
            header: t('campaigns:goals.columns.participantName'),
            accessorKey: 'participantName',
        },
        {
            header: t('campaigns:goals.columns.rankingPosition'),
            cell: (row) => (
                <span className="font-mono text-sm">{row.rankingPosition ?? '—'}</span>
            ),
        },
        {
            header: t('campaigns:goals.columns.score'),
            cell: (row) => (
                <span className="text-sm font-medium">{row.score}</span>
            ),
        },
        {
            header: t('campaigns:goals.columns.groupName'),
            accessorKey: 'groupName',
        },
        {
            header: t('campaigns:goals.columns.gapValue'),
            cell: (row) => (
                <span className="text-sm">{row.gapValue ?? '—'}</span>
            ),
        },
        {
            header: t('campaigns:goals.columns.linkedUser'),
            cell: (row) => (
                row.userId ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        {t('campaigns:goals.linked')}
                    </span>
                ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                        {t('campaigns:goals.notLinked')}
                    </span>
                )
            ),
        },
    ];

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" onClick={onBack}>
                    <ArrowLeft size={16} className="mr-1" /> {t('common:back')}
                </Button>
                {meta && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span className="font-medium">v{meta.importVersion}</span>
                        <span>•</span>
                        <span>{meta.groupType}</span>
                        <span>•</span>
                        <span>{meta.goalType}</span>
                        <span>•</span>
                        <span>{meta.total} {t('campaigns:goals.records')}</span>
                    </div>
                )}
            </div>

            <DataTable<Goal>
                data={goals}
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
        </div>
    );
};
