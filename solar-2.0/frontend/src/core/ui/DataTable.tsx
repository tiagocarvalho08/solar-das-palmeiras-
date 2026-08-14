import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

export interface ColumnDef<T> {
    header: string | React.ReactNode;
    accessorKey?: keyof T;
    cell?: (item: T, index: number) => React.ReactNode;
    className?: string; // For alignment etc.
    stickyLeft?: boolean;
    stickyRight?: boolean;
}

interface PaginationProps {
    page: number;
    total: number;
    limit: number;
    onNext: () => void;
    onPrev: () => void;
    onPageChange?: (page: number) => void;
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

const PageInput: React.FC<{ page: number; maxPage: number; onChange: (page: number) => void }> = ({ page, maxPage, onChange }) => {
    const [localValue, setLocalValue] = useState<string>(String(page));

    useEffect(() => {
        setLocalValue(String(page));
    }, [page]);

    const handleBlurOrEnter = () => {
        const val = parseInt(localValue, 10);
        if (!isNaN(val) && val >= 1 && val <= maxPage) {
            onChange(val);
        } else {
            setLocalValue(String(page));
        }
    };

    return (
        <input
            type="number"
            min={1}
            max={maxPage}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={handleBlurOrEnter}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    handleBlurOrEnter();
                }
            }}
            className="w-16 text-center border rounded px-1.5 py-0.5 bg-white dark:bg-slate-900 border-slate-300 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold h-8"
        />
    );
};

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
    const containerRef = useRef<HTMLDivElement>(null);

    // Dynamic horizontal scroll listening to vertical mouse wheel
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            if (container.scrollWidth > container.clientWidth) {
                container.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => {
            container.removeEventListener('wheel', onWheel);
        };
    }, []);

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
                ref={containerRef}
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
                                const isStickyRight = col.stickyRight;
                                const isStickyLeft = col.stickyLeft;
                                const stickyClass = isStickyRight ? 'sticky right-0 z-10' : (isStickyLeft ? 'sticky left-0 z-10' : '');
                                return (
                                    <th
                                        key={idx}
                                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider whitespace-nowrap border-b ${col.className || ''} ${stickyClass}`}
                                        style={{
                                            borderColor: 'var(--tertiary-color, #e5e7eb)',
                                            color: 'var(--section-text-color, #ffffff)',
                                            ...((isStickyRight || isStickyLeft) ? { backgroundColor: 'var(--primary-color)' } : {})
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
                                                const isStickyRight = col.stickyRight;
                                                const isStickyLeft = col.stickyLeft;
                                                const stickyClass = isStickyRight ? 'sticky right-0 border-l z-10' : (isStickyLeft ? 'sticky left-0 border-r z-10' : '');
                                                return (
                                                    <td
                                                        key={colIdx}
                                                        className={`px-6 py-4 whitespace-nowrap text-sm border-b ${col.className || ''} ${stickyClass}`}
                                                        style={{
                                                            borderColor: 'var(--tertiary-color, #e5e7eb)',
                                                            color: 'var(--text-main, #111827)',
                                                            ...((isStickyRight || isStickyLeft) ? { backgroundColor: 'var(--secondary-color)' } : {})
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
                    <span className="py-2 px-4 text-sm font-medium flex items-center gap-1.5">
                        {t('common:page') || 'Página'}
                        {pagination.onPageChange ? (
                            <PageInput
                                page={pagination.page}
                                maxPage={Math.ceil(pagination.total / pagination.limit)}
                                onChange={pagination.onPageChange}
                            />
                        ) : (
                            <span>{pagination.page}</span>
                        )}
                        {t('common:of') || 'de'} {Math.ceil(pagination.total / pagination.limit)}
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
