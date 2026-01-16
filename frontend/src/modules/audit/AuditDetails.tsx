
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { diffChars, type Change } from 'diff';

interface AuditField {
    field_name: string;
    old_value: any;
    new_value: any;
}

interface AuditDetailData {
    id: string;
    entry_type: 'DATA_CHANGE' | 'EVENT';
    operation: string;
    table_name: string;
    timestamp_utc: string;
    detail?: any;
    fields?: AuditField[];
}

interface AuditDetailsProps {
    auditId: string;
    onClose: () => void;
}

import { Modal } from '../../core/ui/Modal';

// ... interfaces ...

export const AuditDetails: React.FC<AuditDetailsProps> = ({ auditId, onClose }) => {
    const { t } = useTranslation('audit');
    const [data, setData] = useState<AuditDetailData | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!auditId) return;
        setLoading(true);
        fetch(`/api/v1/audit/${auditId}`)
            .then(res => res.json())
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, [auditId]);

    if (!auditId) return null;

    const footer = (
        <button
            onClick={onClose}
            className="px-4 py-2 rounded text-white transition-colors"
            style={{ backgroundColor: 'var(--primary-color)' }}
        >
            {t('close') || 'Close'}
        </button>
    );

    const sortKeys = (obj: any): any => {
        if (obj === null || typeof obj !== 'object') {
            return obj;
        }
        if (Array.isArray(obj)) {
            return obj.map(sortKeys).sort((a, b) => {
                return JSON.stringify(a).localeCompare(JSON.stringify(b));
            });
        }
        return Object.keys(obj).sort().reduce((acc: any, key) => {
            acc[key] = sortKeys(obj[key]);
            return acc;
        }, {});
    };

    return (
        <Modal
            isOpen={!!auditId}
            onClose={onClose}
            title={t('details')}
            footer={footer}
            size="lg"
        >
            <div className="space-y-6">
                {loading ? (
                    <div>Loading...</div>
                ) : data ? (
                    <>
                        {/* Header Info */}
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><strong>{t('operation')}:</strong> {data.operation}</div>
                            <div><strong>{t('type')}:</strong> {data.entry_type}</div>
                            <div><strong>{t('table')}:</strong> {data.table_name || '-'}</div>
                            <div><strong>{t('timestamp')}:</strong> {new Date(data.timestamp_utc).toLocaleString()}</div>
                        </div>

                        {/* Event Details (JSON) */}
                        {data.entry_type === 'EVENT' && data.detail && (
                            <div>
                                <h3 className="font-semibold mb-2">{t('eventDetails')}</h3>
                                <pre className="bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4 rounded text-xs overflow-auto">
                                    {JSON.stringify(sortKeys(data.detail), null, 2)}
                                </pre>
                            </div>
                        )}

                        {/* Data Changes (Table) */}
                        {data.entry_type === 'DATA_CHANGE' && (
                            <div>
                                <h3 className="font-semibold mb-2">{t('changes')}</h3>
                                {data.fields && data.fields.length > 0 ? (
                                    <table className="w-full text-sm text-left border-collapse">
                                        <thead>
                                            <tr
                                                className="text-white"
                                                style={{ backgroundColor: 'var(--primary-color)' }}
                                            >
                                                <th className="p-2 border font-normal" style={{ borderColor: 'var(--tertiary-color)' }}>{t('fieldName')}</th>
                                                <th className="p-2 border font-normal" style={{ borderColor: 'var(--tertiary-color)' }}>{t('oldValue')}</th>
                                                <th className="p-2 border font-normal" style={{ borderColor: 'var(--tertiary-color)' }}>{t('newValue')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.fields.map((field, idx) => {
                                                const sOld = JSON.stringify(sortKeys(field.old_value), null, 2);
                                                const sNew = JSON.stringify(sortKeys(field.new_value), null, 2);
                                                const isChanged = sOld !== sNew;

                                                let oldDiffElements: React.ReactNode[] = [];
                                                let newDiffElements: React.ReactNode[] = [];

                                                if (isChanged) {
                                                    const diffs = diffChars(sOld, sNew);

                                                    diffs.forEach((part: Change, i: number) => {
                                                        // For Old Column: Show deleted (red) and common (content)
                                                        if (part.removed) {
                                                            oldDiffElements.push(
                                                                <span key={i} style={{ backgroundColor: '#fee2e2', color: '#991b1b', fontWeight: 'bold' }}>{part.value}</span>
                                                            );
                                                        } else if (!part.added) {
                                                            oldDiffElements.push(<span key={i}>{part.value}</span>);
                                                        }

                                                        // For New Column: Show added (green) and common (content)
                                                        if (part.added) {
                                                            newDiffElements.push(
                                                                <span key={i} style={{ backgroundColor: '#dcfce7', color: '#166534', fontWeight: 'bold' }}>{part.value}</span>
                                                            );
                                                        } else if (!part.removed) {
                                                            newDiffElements.push(<span key={i}>{part.value}</span>);
                                                        }
                                                    });
                                                } else {
                                                    oldDiffElements.push(<span key="no-change">{sOld}</span>);
                                                    newDiffElements.push(<span key="no-change">{sNew}</span>);
                                                }

                                                return (
                                                    <tr key={idx} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                                                        <td className="p-2 border dark:border-gray-600">
                                                            {field.field_name}
                                                            {isChanged && <span className="ml-2 text-xs text-blue-500 font-bold">(Diff)</span>}
                                                        </td>
                                                        <td className="p-2 border dark:border-gray-600">
                                                            <div className={isChanged ? '' : 'text-gray-400 dark:text-gray-600'}>
                                                                <pre className="whitespace-pre-wrap break-all">{oldDiffElements}</pre>
                                                            </div>
                                                        </td>
                                                        <td className="p-2 border dark:border-gray-600">
                                                            <div className={isChanged ? '' : 'text-gray-400 dark:text-gray-600'}>
                                                                <pre className="whitespace-pre-wrap break-all">{newDiffElements}</pre>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                ) : (
                                    <p className="text-gray-500 italic">{t('noChanges')}</p>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-red-500">Failed to load data.</div>
                )}
            </div>
        </Modal>
    );
};
