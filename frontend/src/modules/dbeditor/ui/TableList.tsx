import React, { useState, useEffect } from 'react';
import { dbEditorApi } from '../api/dbEditorApi';
import type { TableMetadata } from '../api/dbEditorApi';
import { useNavigate } from 'react-router-dom';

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

            <div className="shadow rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--input-bg-color)' }}>
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead style={{ backgroundColor: 'var(--primary-color)' }}>
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Table Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Records</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Size</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Columns</th>
                            <th className="px-6 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">Action</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {loading ? (
                            <tr style={{ backgroundColor: 'var(--input-bg-color)' }}><td colSpan={5} className="text-center p-4">Loading...</td></tr>
                        ) : filteredTables.length === 0 ? (
                            <tr style={{ backgroundColor: 'var(--input-bg-color)' }}><td colSpan={5} className="text-center p-4 text-gray-500">No tables found</td></tr>
                        ) : (
                            filteredTables.map((table) => (
                                <tr key={table.tableName} className="transition-colors" style={{ backgroundColor: 'var(--input-bg-color)' }}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-900">{table.tableName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{table.rowCount}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{table.size}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{table.columnCount}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                        <button
                                            onClick={() => navigate(`/db-editor/${table.tableName}`)}
                                            className="text-primary hover:opacity-80 font-medium transition-colors"
                                        >
                                            View Data
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
