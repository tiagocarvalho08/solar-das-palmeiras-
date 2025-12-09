import React from 'react';
import { Button } from './Button';

export interface ColumnDef<T> {
    header: string;
    accessorKey?: keyof T;
    cell?: (item: T) => React.ReactNode;
    className?: string; // For alignment etc.
}

interface PaginationProps {
    page: number;
    total: number;
    limit: number;
    onNext: () => void;
    onPrev: () => void;
}

interface DataTableProps<T> {
    data: T[];
    columns: ColumnDef<T>[];
    keyExtractor: (item: T, index: number) => string | number;
    loading?: boolean;
    emptyMessage?: string;
    pagination?: PaginationProps;
    containerStyle?: React.CSSProperties;
}

export function DataTable<T>({
    data,
    columns,
    keyExtractor,
    loading = false,
    emptyMessage = 'No data found',
    pagination,
    containerStyle
}: DataTableProps<T>) {

    // Simple default cell renderer
    const renderCell = (item: T, col: ColumnDef<T>) => {
        if (col.cell) return col.cell(item);
        if (col.accessorKey) return String(item[col.accessorKey]);
        return null;
    };

    const hasNext = pagination ? (pagination.page * pagination.limit) < pagination.total : false;
    const hasPrev = pagination ? pagination.page > 1 : false;

    return (
        <div className="flex flex-col gap-4">
            <div
                className="shadow rounded-lg overflow-x-auto custom-scrollbar"
                style={{ backgroundColor: 'var(--input-bg-color)', ...containerStyle }}
            >
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead style={{ backgroundColor: 'var(--primary-color)' }}>
                        <tr>
                            {columns.map((col, idx) => (
                                <th
                                    key={idx}
                                    className={`px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider ${col.className || ''}`}
                                >
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {loading ? (
                            <tr style={{ backgroundColor: 'var(--input-bg-color)' }}>
                                <td colSpan={columns.length} className="text-center p-4">Loading...</td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr style={{ backgroundColor: 'var(--input-bg-color)' }}>
                                <td colSpan={columns.length} className="text-center p-4 text-gray-500">{emptyMessage}</td>
                            </tr>
                        ) : (
                            data.map((item, rowIdx) => (
                                <tr
                                    key={keyExtractor(item, rowIdx)}
                                    className="transition-colors hover:opacity-90"
                                    style={{ backgroundColor: 'var(--input-bg-color)' }}
                                >
                                    {columns.map((col, colIdx) => (
                                        <td
                                            key={colIdx}
                                            className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-900 ${col.className || ''}`}
                                        >
                                            {renderCell(item, col)}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {pagination && (
                <div className="flex gap-2 justify-center items-center">
                    <Button
                        disabled={!hasPrev || loading}
                        onClick={pagination.onPrev}
                        variant="secondary"
                    >
                        Prev
                    </Button>
                    <span className="py-2 px-4 text-sm font-medium">
                        Page {pagination.page}
                        {/* 
                           Optional: Display total pages if desired, but user just asked for "disable next"
                           of {Math.ceil(pagination.total / pagination.limit)} 
                        */}
                    </span>
                    <Button
                        disabled={!hasNext || loading}
                        onClick={pagination.onNext}
                        variant="primary" // or secondary depending on design
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}
