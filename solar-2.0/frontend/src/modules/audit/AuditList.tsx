import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { DataTable } from '../../core/ui/DataTable';
import type { ColumnDef } from '../../core/ui/DataTable';
import { PageHeader } from '../../core/ui/PageHeader';
import { Section } from '../../core/ui/Section';
import { AuditDetails } from './AuditDetails';
import { Button } from '../../core/ui/Button';
import { Input } from '../../core/ui/Input';
import { DatePicker } from '../../core/ui/DatePicker';
// import { Select } from '../../core/ui/Select';
import { Eye, Search, X } from 'lucide-react';
import { auditApi } from './api/auditApi';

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

    // Pagination State
    const [page, setPage] = useState(1);
    const [limit] = useState(10); // setLimit unused for now
    const [total, setTotal] = useState(0);

    // Filter State
    const [filters, setFilters] = useState({
        operation: '',
        module_name: '',
        table_name: '',
        user_name: '',
        start_date: '',
        end_date: ''
    });

    const [searchTrigger, setSearchTrigger] = useState(0);

    const fetchLogs = async () => {
        console.log('AuditList: Fetching logs...', { page, limit, filters });
        setLoading(true);
        try {
            const queryFilters: any = {};
            if (filters.operation) queryFilters.operation = { contains: filters.operation };
            if (filters.module_name) queryFilters.module_name = { contains: filters.module_name };
            if (filters.table_name) queryFilters.table_name = { contains: filters.table_name };
            if (filters.user_name) queryFilters.user_name = { contains: filters.user_name };

            if (filters.start_date || filters.end_date) {
                queryFilters.timestamp_utc = {};
                if (filters.start_date) queryFilters.timestamp_utc.gte = new Date(filters.start_date).toISOString();
                // Ensure end date covers the full day if basic date string
                if (filters.end_date) {
                    const endDate = new Date(filters.end_date);
                    endDate.setHours(23, 59, 59, 999);
                    queryFilters.timestamp_utc.lte = endDate.toISOString();
                }
            }

            const response = await auditApi.findAll(page, limit, queryFilters);

            console.log('AuditList: Fetched data', response);
            if (response && response.data) {
                setLogs(response.data);
                if (response.meta) {
                    setTotal(response.meta.total);
                }
            } else {
                setLogs([]);
                setTotal(0);
            }
        } catch (error) {
            console.error('AuditList: Failed to fetch audit logs', error);
        } finally {
            setLoading(false);
        }
    };

    /**
     * Effect triggers on:
     * - Mount (initial fetch)
     * - Page change (pagination)
     * - Limit change (though currently fixed)
     * - Search Trigger (explicit user action)
     */
    useEffect(() => {
        fetchLogs();
    }, [page, limit, searchTrigger]);

    const handleSearch = () => {
        // If page is not 1, setPage(1) triggers effect via page dependency.
        // If page IS 1, setPage(1) does nothing, so we need searchTrigger to force effect.
        if (page !== 1) {
            setPage(1);
        } else {
            setSearchTrigger(prev => prev + 1);
        }
    };

    const handleClear = () => {
        setFilters({
            operation: '',
            module_name: '',
            table_name: '',
            user_name: '',
            start_date: '',
            end_date: ''
        });
        if (page !== 1) {
            setPage(1);
        } else {
            setSearchTrigger(prev => prev + 1);
        }
    };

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
                <div className="flex flex-col gap-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <div className="col-span-1">
                            <DatePicker
                                label={t('start_date')}
                                value={filters.start_date}
                                onChange={(d) => setFilters(prev => ({ ...prev, start_date: d }))}
                            />
                        </div>
                        <div className="col-span-1">
                            <DatePicker
                                label={t('end_date')}
                                value={filters.end_date}
                                onChange={(d) => setFilters(prev => ({ ...prev, end_date: d }))}
                            />
                        </div>
                        <div className="col-span-1">
                            <Input
                                label={t('operation')}
                                value={filters.operation}
                                onChange={(e) => setFilters(prev => ({ ...prev, operation: e.target.value }))}
                                placeholder="INSERT, UPDATE..."
                            />
                        </div>
                        <div className="col-span-1">
                            <Input
                                label={t('module')}
                                value={filters.module_name}
                                onChange={(e) => setFilters(prev => ({ ...prev, module_name: e.target.value }))}
                            />
                        </div>
                        <div className="col-span-1">
                            <Input
                                label={t('table')}
                                value={filters.table_name}
                                onChange={(e) => setFilters(prev => ({ ...prev, table_name: e.target.value }))}
                            />
                        </div>
                        <div className="col-span-1">
                            <Input
                                label={t('user')}
                                value={filters.user_name}
                                onChange={(e) => setFilters(prev => ({ ...prev, user_name: e.target.value }))}
                            />
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={handleClear} disabled={loading}>
                            <X className="w-4 h-4 mr-2" />
                            {t('clear')}
                        </Button>
                        <Button onClick={handleSearch} disabled={loading}>
                            <Search className="w-4 h-4 mr-2" />
                            {t('search')}
                        </Button>
                    </div>
                </div>

                <DataTable
                    data={logs}
                    columns={columns}
                    loading={loading}
                    keyExtractor={(item) => item.id}
                    pagination={{
                        page,
                        total,
                        limit,
                        onNext: () => setPage(p => p + 1),
                        onPrev: () => setPage(p => p - 1)
                    }}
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
