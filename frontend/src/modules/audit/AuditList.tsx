import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from '../../core/ui/DataTable';
import type { ColumnDef } from '../../core/ui/DataTable';
import { PageHeader } from '../../core/ui/PageHeader';
import { Section } from '../../core/ui/Section';
import { AuditDetails } from './AuditDetails';
import { Button } from '../../core/ui/Button';
import { Eye } from 'lucide-react';

interface AuditLog {
    id: string;
    entry_type: 'DATA_CHANGE' | 'EVENT';
    operation: string;
    table_name: string;
    user_name: string;
    timestamp_utc: string;
    module_name: string;
}

export const AuditList: React.FC = () => {
    console.log('AuditList: Rendering component');
    const { t } = useTranslation('audit');
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

    const fetchLogs = async () => {
        console.log('AuditList: Fetching logs...');
        setLoading(true);
        try {
            const response = await fetch('/api/audit');
            const data = await response.json();
            console.log('AuditList: Fetched data', data);
            if (data && Array.isArray(data.data)) {
                setLogs(data.data);
            } else if (Array.isArray(data)) {
                setLogs(data); // Handle if API returns direct array
            } else {
                console.warn('AuditList: Unexpected API response format', data);
                setLogs([]);
            }
        } catch (error) {
            console.error('AuditList: Failed to fetch audit logs', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const columns: ColumnDef<AuditLog>[] = [
        { accessorKey: 'operation', header: t('operation') },
        { accessorKey: 'table_name', header: t('table') },
        { accessorKey: 'module_name', header: t('module') },
        { accessorKey: 'user_name', header: t('user') },
        {
            accessorKey: 'timestamp_utc',
            header: t('date'),
            cell: (item) => {
                try {
                    return new Date(item.timestamp_utc).toLocaleString();
                } catch (e) {
                    return item.timestamp_utc;
                }
            }
        },
        {
            header: t('details'),
            cell: (row) => (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedLogId(row.id)}
                    title={t('details')}
                >
                    <Eye className="w-4 h-4" />
                </Button>
            ),
        },
    ];

    console.log('AuditList: About to render JSX. Logs count:', logs.length);

    return (
        <div className="p-6">
            <PageHeader
                title={t('pageTitle')}
                subtitle={t('pageSubtitle')}
            />

            <Section title={t('filters')}>
                <DataTable
                    data={logs}
                    columns={columns}
                    loading={loading}
                    keyExtractor={(item) => item.id}
                />
            </Section>

            {selectedLogId && (
                <AuditDetails
                    auditId={selectedLogId}
                    onClose={() => setSelectedLogId(null)}
                />
            )}
        </div>
    );
};
