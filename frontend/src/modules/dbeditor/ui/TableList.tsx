import React, { useState, useEffect } from 'react';
import { dbEditorApi } from '../api/dbEditorApi';
import type { TableMetadata } from '../api/dbEditorApi';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';

export const TableList: React.FC = () => {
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
        { header: 'Table Name', accessorKey: 'tableName', className: 'font-medium' },
        { header: 'Records', accessorKey: 'rowCount', className: 'text-gray-500 dark:text-gray-400' },
        { header: 'Size', accessorKey: 'size', className: 'text-gray-500 dark:text-gray-400' },
        { header: 'Columns', accessorKey: 'columnCount', className: 'text-gray-500 dark:text-gray-400' },
        {
            header: 'Action',
            className: 'text-right',
            cell: (table) => (
                <button
                    onClick={() => navigate(`/db-editor/${table.tableName}`)}
                    className="text-primary hover:opacity-80 font-medium transition-colors"
                >
                    View Data
                </button>
            )
        }
    ];

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Database Tables</h1>
                <input
                    type="text"
                    placeholder="Search tables..."
                    className="px-4 py-2 border rounded-lg dark:border-gray-600 focus:outline-none focus:border-primary"
                    style={{ backgroundColor: 'var(--input-bg-color)' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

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
