import { DataTable } from "../../../core/ui/DataTable";
import { PageHeader } from "../../../core/ui/PageHeader";
import { emailApi } from "../api/emailApi";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card } from "../../../core/ui/Card";
import { Input } from "../../../core/ui/Input";
import { Badge } from "../../../core/ui/Badge";
import type { PaginationParams } from "../../../core/types/pagination";

export function EmailLogs() {
    const { t } = useTranslation('email');
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [params, setParams] = useState<PaginationParams>({ page: 1, limit: 10 });
    const [filter, setFilter] = useState('');

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await emailApi.getLogs({ ...params, filters: filter ? { destinatario: filter } : undefined });
            setData(res.data);
            setTotal(res.meta.total);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [params, filter]); // Debounce filter in real app

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('logs.title', { defaultValue: 'Email Logs' })}
                subtitle={t('logs.subtitle', { defaultValue: 'History of sent emails' })}
            />

            <Card className="p-4">
                <Input
                    placeholder="Search recipient..."
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                />
            </Card>

            <DataTable
                data={data}
                loading={loading}
                keyExtractor={(item) => item.id}
                columns={[
                    { header: 'Recipient', accessorKey: 'recipient' },
                    { header: 'Subject', accessorKey: 'subject' },
                    { header: 'Provider', accessorKey: 'provider' },
                    {
                        header: 'Status',
                        accessorKey: 'status',
                        cell: (item) => (
                            <Badge variant={item.status === 'SENT' ? 'success' : item.status === 'ERROR' ? 'error' : 'warning'}>
                                {item.status}
                            </Badge>
                        )
                    },
                    { header: 'Error', accessorKey: 'errorMessage' },
                    { header: 'Date', accessorKey: 'createdAt', cell: (item) => new Date(item.createdAt).toLocaleString() },
                ]}
                pagination={{
                    page: params.page || 1,
                    limit: params.limit || 10,
                    total,
                    onNext: () => setParams((prev: PaginationParams) => ({ ...prev, page: (prev.page || 1) + 1 })),
                    onPrev: () => setParams((prev: PaginationParams) => ({ ...prev, page: Math.max((prev.page || 1) - 1, 1) })),
                }}
            />
        </div>
    );
}
