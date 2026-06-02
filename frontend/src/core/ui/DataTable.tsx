import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

export interface ColumnDef<T> {
    header: string;
    accessorKey?: keyof T;
    cell?: (item: T, index: number) => React.ReactNode;
    className?: string; // For alignment etc.
    stickyRight?: boolean;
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
    onRowClick?: (item: T) => void;
    renderRowDetails?: (item: T) => React.ReactNode;
    expandedRowIds?: (string | number)[];
}

export function DataTable<T>({
    data,
    columns,
    keyExtractor,
    loading = false,
    emptyMessage,
    pagination,
    containerStyle,
    onRowClick,
    renderRowDetails,
    expandedRowIds
}: DataTableProps<T>) {
    const { t } = useTranslation();

    // Simple default cell renderer
    const renderCell = (item: T, col: ColumnDef<T>, index: number) => {
        if (col.cell) return col.cell(item, index);
        if (col.accessorKey) return String(item[col.accessorKey]);
        return null;
    };

    const hasNext = pagination ? (pagination.page * pagination.limit) < pagination.total : false;
    const hasPrev = pagination ? pagination.page > 1 : false;

    return (
        <div className="flex flex-col gap-4">
            <div
                className="shadow-md rounded-lg w-full overflow-x-auto custom-scrollbar border transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
                style={{
                    backgroundColor: 'var(--secondary-color, #ffffff)',
                    borderColor: 'var(--tertiary-color, #e5e7eb)',
                    ...containerStyle
                }}
            >
                <table className="min-w-full">
                    <thead style={{ backgroundColor: 'var(--primary-color)' }}>
                        <tr>
                            {columns.map((col, idx) => {
                                const isSticky = col.stickyRight;
                                return (
                                    <th
                                        key={idx}
                                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider border-b ${col.className || ''} ${isSticky ? 'sticky right-0 z-10' : ''}`}
                                        style={{
                                            borderColor: 'var(--tertiary-color, #e5e7eb)',
                                            color: 'var(--section-text-color, #ffffff)',
                                            ...(isSticky ? { backgroundColor: 'var(--primary-color)' } : {})
                                        }}
                                    >
                                        {col.header}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody style={{ backgroundColor: 'var(--secondary-color, #ffffff)' }}>
                        {loading ? (
                            <tr style={{ backgroundColor: 'var(--secondary-color)' }}>
                                <td
                                    colSpan={columns.length}
                                    className="text-center p-4 border-b font-medium"
                                    style={{ borderColor: 'var(--tertiary-color, #e5e7eb)', color: 'var(--text-secondary, #6b7280)' }}
                                >
                                    {t('common:loading')}
                                </td>
                            </tr>
                        ) : data.length === 0 ? (
                            <tr style={{ backgroundColor: 'var(--secondary-color)' }}>
                                <td
                                    colSpan={columns.length}
                                    className="text-center p-4 border-b italic"
                                    style={{ borderColor: 'var(--tertiary-color, #e5e7eb)', color: 'var(--text-secondary, #9ca3af)' }}
                                >
                                    {emptyMessage || t('common:noData')}
                                </td>
                            </tr>
                        ) : (
                            data.map((item, rowIdx) => {
                                const itemId = keyExtractor(item, rowIdx);
                                const isExpanded = renderRowDetails && expandedRowIds?.includes(itemId);

                                return (
                                    <React.Fragment key={itemId}>
                                        <tr
                                            className={`transition-colors hover:opacity-90 ${onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}`}
                                            style={{ backgroundColor: 'var(--secondary-color)' }}
                                            onClick={() => onRowClick && onRowClick(item)}
                                        >
                                            {columns.map((col, colIdx) => {
                                                const isSticky = col.stickyRight;
                                                return (
                                                    <td
                                                        key={colIdx}
                                                        className={`px-6 py-4 whitespace-nowrap text-sm border-b ${col.className || ''} ${isSticky ? 'sticky right-0 border-l' : ''}`}
                                                        style={{
                                                            borderColor: 'var(--tertiary-color, #e5e7eb)',
                                                            color: 'var(--text-main, #111827)',
                                                            ...(isSticky ? { backgroundColor: 'var(--secondary-color)' } : {})
                                                        }}
                                                    >
                                                        {renderCell(item, col, rowIdx)}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                        {isExpanded && (
                                            <tr style={{ backgroundColor: 'var(--secondary-color)' }}>
                                                <td
                                                    colSpan={columns.length}
                                                    className="px-6 py-4 border-b"
                                                    style={{ borderColor: 'var(--tertiary-color, #e5e7eb)' }}
                                                >
                                                    {renderRowDetails(item)}
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })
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
                        {t('common:prev')}
                    </Button>
                    <span className="py-2 px-4 text-sm font-medium">
                        {t('common:page')} {pagination.page} {t('common:of')} {Math.ceil(pagination.total / pagination.limit)}
                    </span>
                    <Button
                        disabled={!hasNext || loading}
                        onClick={pagination.onNext}
                        variant="primary"
                    >
                        {t('common:next')}
                    </Button>
                </div>
            )}
        </div>
    );
}
