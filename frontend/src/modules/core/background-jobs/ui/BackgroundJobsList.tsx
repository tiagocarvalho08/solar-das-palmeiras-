import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCcw, AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';
import type { ColumnDef } from '../../../../core/ui/DataTable';
import { DataTable } from '../../../../core/ui/DataTable';
import { Card, CardHeader, CardTitle, CardContent } from '../../../../core/ui/Card';
import { Button } from '../../../../core/ui/Button';
import { Badge } from '../../../../core/ui/Badge';
import { ConfirmDialog } from '../../../../core/ui/ConfirmDialog';
import { backgroundJobsApi } from '../api/backgroundJobsApi';
import type { BackgroundJob } from '../api/backgroundJobsApi';
import { extractErrorMessage } from '../../../../core/utils/error';

export const BackgroundJobsList: React.FC = () => {
    const { t } = useTranslation(['background-jobs', 'common']);

    const [page, setPage] = useState(1);
    const limit = 10;

    const [data, setData] = useState<BackgroundJob[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    const [jobToRetry, setJobToRetry] = useState<BackgroundJob | null>(null);

    const fetchJobs = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await backgroundJobsApi.getJobs({ page, limit });
            setData(response.data || []);
            setTotal(response.meta?.total || 0);
        } catch (error) {
            toast.error(extractErrorMessage(error, t));
        } finally {
            setIsLoading(false);
        }
    }, [page, limit, t]);

    useEffect(() => {
        fetchJobs();
        const interval = setInterval(() => {
            fetchJobs();
        }, 10000);
        return () => clearInterval(interval);
    }, [fetchJobs]);

    const handleRetry = async (id: string) => {
        try {
            await backgroundJobsApi.retryJob(id);
            toast.success(t('background-jobs:messages.retrySuccess'));
            setJobToRetry(null);
            fetchJobs(); // atualiza a lista
        } catch (error) {
            toast.error(extractErrorMessage(error, t));
            setJobToRetry(null);
        }
    };

    const columns = useMemo<ColumnDef<BackgroundJob>[]>(() => [
        {
            header: t('background-jobs:table.type'),
            accessorKey: 'type',
        },
        {
            header: t('background-jobs:table.status'),
            accessorKey: 'status',
            cell: (item) => {
                let color: 'success' | 'error' | 'warning' | 'info' | 'neutral' = 'neutral';
                if (item.status === 'COMPLETED') color = 'success';
                else if (item.status === 'FAILED') color = 'error';
                else if (item.status === 'PROCESSING') color = 'warning';

                return <Badge variant={color}>{item.status}</Badge>;
            }
        },
        {
            header: t('background-jobs:table.attempts'),
            accessorKey: 'attempts',
        },
        {
            header: t('background-jobs:table.createdAt'),
            accessorKey: 'created_at',
            cell: (item) => new Date(item.created_at).toLocaleString()
        },
        {
            header: t('background-jobs:table.error'),
            accessorKey: 'error',
            cell: (item) => {
                const err = item.error;
                return err ? (
                    <div className="flex items-center text-red-500 text-xs truncate max-w-[200px]" title={err}>
                        <AlertTriangle className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{err}</span>
                    </div>
                ) : '-';
            }
        },
        {
            header: t('common:actions'),
            accessorKey: 'id',
            cell: (item) => {
                if (item.status === 'FAILED') {
                    return (
                        <Button
                            variant="ghost"
                            size="sm"
                            title={t('background-jobs:actions.retry')}
                            onClick={() => setJobToRetry(item)}
                        >
                            <RefreshCcw className="w-4 h-4 text-blue-500" />
                        </Button>
                    );
                }
                return null;
            }
        }
    ], [t]);

    const handlePrev = () => setPage(p => Math.max(1, p - 1));
    const handleNext = () => setPage(p => p + 1);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">{t('background-jobs:title')}</h1>
                    <p className="text-muted-foreground">{t('background-jobs:description')}</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('background-jobs:table.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable
                        columns={columns}
                        data={data}
                        keyExtractor={(item) => item.id}
                        loading={isLoading}
                        pagination={{
                            page,
                            limit,
                            total,
                            onPrev: handlePrev,
                            onNext: handleNext
                        }}
                    />
                </CardContent>
            </Card>

            <ConfirmDialog
                isOpen={!!jobToRetry}
                title={t('background-jobs:actions.retryTitle')}
                description={t('background-jobs:actions.retryConfirm')}
                confirmLabel={t('common:confirm')}
                cancelLabel={t('common:cancel')}
                onConfirm={() => {
                    if (jobToRetry) {
                        handleRetry(jobToRetry.id);
                    }
                }}
                onCancel={() => setJobToRetry(null)}
                variant="primary"
            />
        </div>
    );
};
