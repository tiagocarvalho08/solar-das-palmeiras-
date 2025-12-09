import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { dbEditorApi } from '../api/dbEditorApi';
import type { TableRecord } from '../api/dbEditorApi';
import { Button } from '../../../core/ui/Button';

export const RecordList: React.FC = () => {
    const { tableName } = useParams<{ tableName: string }>();
    const navigate = useNavigate();
    const [data, setData] = useState<TableRecord[]>([]);
    const [columns, setColumns] = useState<{ column_name: string; data_type: string }[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValues, setEditValues] = useState<any>({});

    useEffect(() => {
        if (tableName) loadRecords();
    }, [tableName, page]);

    const loadRecords = async () => {
        if (!tableName) return;
        setLoading(true);
        try {
            const res = await dbEditorApi.getRecords(tableName, page);
            setData(res.data);
            setColumns(res.columns);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleEdit = (record: TableRecord) => {
        setEditingId(record.id); // Assuming 'id' column exists, logic can be improved to detect PK
        setEditValues({ ...record });
    };

    const handleSave = async () => {
        if (!tableName || !editingId) return;
        try {
            await dbEditorApi.updateRecord(tableName, editingId, editValues);
            setEditingId(null);
            loadRecords(); // Reload to see changes
        } catch (err) {
            alert('Failed to update record');
        }
    };

    const handleChange = (column: string, value: any) => {
        setEditValues((prev: any) => ({ ...prev, [column]: value }));
    };

    const getKeys = () => columns.map(c => c.column_name);

    return (
        <div className="p-6">
            <div className="flex items-center mb-6 gap-4">
                <Button variant="secondary" onClick={() => navigate('/db-editor')}>Back</Button>
                <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Table: {tableName}</h1>
            </div>

            <div className="shadow rounded-lg overflow-x-auto" style={{ backgroundColor: 'var(--input-bg-color)' }}>
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead style={{ backgroundColor: 'var(--primary-color)' }}>
                        <tr>
                            {getKeys().map((key) => (
                                <th key={key} className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                    {key}
                                </th>
                            ))}
                            <th className="px-6 py-3 text-right text-white">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {loading ? (
                            <tr><td colSpan={getKeys().length + 1} className="text-center p-4">Loading...</td></tr>
                        ) : data.map((record, idx) => {
                            const isEditing = record.id === editingId;
                            return (
                                <tr key={record.id || idx} style={{ backgroundColor: 'var(--input-bg-color)' }}>
                                    {getKeys().map((key) => (
                                        <td key={key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-900">
                                            {isEditing ? (
                                                <input
                                                    className="border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full focus:outline-none focus:border-primary dark:bg-gray-700"
                                                    style={{ backgroundColor: 'var(--input-bg-color)' }}
                                                    value={editValues[key] || ''}
                                                    onChange={(e) => handleChange(key, e.target.value)}
                                                />
                                            ) : (
                                                String(record[key])
                                            )}
                                        </td>
                                    ))}
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        {isEditing ? (
                                            <div className="flex gap-2 justify-end">
                                                <button onClick={handleSave} className="text-primary hover:opacity-80 font-medium">Save</button>
                                                <button onClick={() => setEditingId(null)} className="text-gray-600 hover:text-gray-900 font-medium">Cancel</button>
                                            </div>
                                        ) : (
                                            <button onClick={() => handleEdit(record)} className="text-primary hover:opacity-80 font-medium">Edit</button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="mt-4 flex gap-2 justify-center">
                <Button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</Button>
                <span className="py-2 px-4">Page {page}</span>
                <Button onClick={() => setPage(p => p + 1)}>Next</Button>
            </div>
        </div>
    );
};
