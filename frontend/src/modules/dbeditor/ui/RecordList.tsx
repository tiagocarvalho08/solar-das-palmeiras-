import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { dbEditorApi } from '../api/dbEditorApi';
import type { TableRecord } from '../api/dbEditorApi';
import { Button } from '../../../core/ui/Button';
import { DataTable } from '../../../core/ui/DataTable';
import { PageHeader } from '../../../core/ui/PageHeader';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { useTranslation } from 'react-i18next';
import { Pencil, Check, X } from 'lucide-react';
import { useUI } from '../../../core/contexts/UIContext';

export const RecordList: React.FC = () => {
    const { t } = useTranslation(['dbeditor', 'common']);
    const { alert } = useUI();
    const { tableName } = useParams<{ tableName: string }>();
    const navigate = useNavigate();
    const [data, setData] = useState<TableRecord[]>([]);
    const [total, setTotal] = useState(0);
    // ... existing state ...
    const [columns, setColumns] = useState<{ column_name: string; data_type: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValues, setEditValues] = useState<any>({});
    const LIMIT = 30; // Matches backend default

    useEffect(() => {
        if (tableName) loadRecords();
    }, [tableName, page]);

    const loadRecords = async () => {
        if (!tableName) return;
        setLoading(true);
        try {
            const res = await dbEditorApi.getRecords(tableName, page);
            setData(res.data);
            setTotal(res.meta.total);
            setColumns(res.columns);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (record: TableRecord) => {
        setEditingId(record.id);
        setEditValues({ ...record });
    };

    const handleSave = async () => {
        if (!tableName || !editingId) return;
        try {
            await dbEditorApi.updateRecord(tableName, editingId, editValues);
            setEditingId(null);
            loadRecords();
        } catch (err) {
            await alert({
                title: t('common:error', 'Error'),
                message: 'Failed to update record',
            });
        }
    };

    const handleChange = (column: string, value: any) => {
        setEditValues((prev: any) => ({ ...prev, [column]: value }));
    };

    // Construct columns for DataTable
    const tableColumns: ColumnDef<TableRecord>[] = columns.map(col => ({
        header: col.column_name,
        accessorKey: col.column_name,
        cell: (record) => {
            const isEditing = record.id === editingId;
            const key = col.column_name;

            if (isEditing) {
                return (
                    <input
                        className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full focus:outline-none focus:border-primary dark:bg-gray-700"
                        style={{ backgroundColor: 'var(--input-bg-color)' }}
                        value={editValues[key] || ''}
                        onChange={(e) => handleChange(key, e.target.value)}
                    />
                );
            }
            return String(record[key]);
        }
    }));

    // Add Actions column
    tableColumns.push({
        header: t('common:actions'),
        className: 'text-right',
        stickyRight: true,
        cell: (record) => {
            const isEditing = record.id === editingId;
            return isEditing ? (
                <div className="flex gap-2 justify-end">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleSave}
                        title={t('common:save')}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                    >
                        <Check className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                        title={t('common:cancel')}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                        <X className="w-4 h-4" />
                    </Button>
                </div>
            ) : (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(record)}
                    title={t('common:edit')}
                >
                    <Pencil className="w-4 h-4" />
                </Button>
            );
        }
    });

    return (
        <div className="p-6">
            <PageHeader
                title={`${t('dbeditor:table')}: ${tableName}`}
                action={
                    <Button variant="secondary" onClick={() => navigate('/db-editor')}>{t('common:back')}</Button>
                }
            />

            <DataTable
                data={data}
                columns={tableColumns}
                keyExtractor={(record, idx) => record.id || idx}
                loading={loading}
                emptyMessage={t('dbeditor:noRecordsFound')}
                pagination={{
                    page,
                    total,
                    limit: LIMIT,
                    onNext: () => setPage(p => p + 1),
                    onPrev: () => setPage(p => p - 1)
                }}
            />
        </div>
    );
};
