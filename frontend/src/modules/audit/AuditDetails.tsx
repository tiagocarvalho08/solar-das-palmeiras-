
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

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
        fetch(`/api/audit/${auditId}`)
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
                                <pre className="bg-gray-100 dark:bg-gray-900 p-4 rounded text-xs overflow-auto">
                                    {JSON.stringify(data.detail, null, 2)}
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
                                                <th className="p-2 border" style={{ borderColor: 'var(--tertiary-color)' }}>{t('fieldName')}</th>
                                                <th className="p-2 border font-normal" style={{ borderColor: 'var(--tertiary-color)' }}>{t('oldValue')}</th>
                                                <th className="p-2 border font-normal" style={{ borderColor: 'var(--tertiary-color)' }}>{t('newValue')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.fields.map((field, idx) => (
                                                <tr key={idx} className="border-b dark:border-gray-700">
                                                    <td className="p-2 border dark:border-gray-600 font-mono">{field.field_name}</td>
                                                    <td className="p-2 border dark:border-gray-600 text-red-600 dark:text-red-400">
                                                        <pre className="whitespace-pre-wrap">{JSON.stringify(field.old_value)}</pre>
                                                    </td>
                                                    <td className="p-2 border dark:border-gray-600 text-green-600 dark:text-green-400">
                                                        <pre className="whitespace-pre-wrap">{JSON.stringify(field.new_value)}</pre>
                                                    </td>
                                                </tr>
                                            ))}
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
