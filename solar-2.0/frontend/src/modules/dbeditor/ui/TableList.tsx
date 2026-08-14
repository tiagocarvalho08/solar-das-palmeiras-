import React, { useState, useEffect } from 'react';
import { dbEditorApi } from '../api/dbEditorApi';
import type { TableMetadata } from '../api/dbEditorApi';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../core/ui/DataTable';
import { PageHeader } from '../../../core/ui/PageHeader';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../core/ui/Button';
import { Eye } from 'lucide-react';

export const TableList: React.FC = () => {
    const { t } = useTranslation(['dbeditor', 'common']);
    const [tables, setTables] = useState<TableMetadata[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        loadTables();
    }, []);

    const loadTables = async () => {
        try {
            const data = await dbEditorApi.getTables();
            setTables(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const filteredTables = tables.filter(t => t.tableName.toLowerCase().includes(search.toLowerCase()));

    const columns: ColumnDef<TableMetadata>[] = [
        { header: t('dbeditor:tableName'), accessorKey: 'tableName', className: 'font-medium' },
        { header: t('dbeditor:records'), accessorKey: 'rowCount', className: 'text-gray-500 dark:text-gray-400' },
        { header: t('dbeditor:size'), accessorKey: 'size', className: 'text-gray-500 dark:text-gray-400' },
        { header: t('dbeditor:columns'), accessorKey: 'columnCount', className: 'text-gray-500 dark:text-gray-400' },
        {
            header: t('common:action'),
            className: 'text-right',
            stickyRight: true,
            cell: (table) => (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/db-editor/${table.tableName}`)}
                    title={t('dbeditor:viewData')}
                >
                    <Eye className="w-4 h-4" />
                </Button>
            )
        }
    ];

    return (
        <div className="p-6">
            <PageHeader
                title={t('dbeditor:databaseTables')}
                action={
                    <div className="w-64">
                        <input
                            type="text"
                            placeholder={t('dbeditor:searchTables')}
                            className="w-full px-4 py-2 border rounded-lg dark:border-gray-600 focus:outline-none focus:border-primary"
                            style={{ backgroundColor: 'var(--secondary-color)' }}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                }
            />

            <DataTable
                data={filteredTables}
                columns={columns}
                keyExtractor={(t) => t.tableName}
                loading={loading}
                emptyMessage="No tables found"
            />
        </div>
    );
};
