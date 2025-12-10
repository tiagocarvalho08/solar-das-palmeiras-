import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Section } from '../../core/ui/Section';
import { PageHeader } from '../../core/ui/PageHeader';
import { AddressMasterApi } from './api/address-master.api';

export const AddressMasterPage: React.FC = () => {
    const { t } = useTranslation('address');
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState<{ total: number; imported: number; errors: any[] } | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            setResult(null);
            setError(null);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        setError(null);
        try {
            const res = await AddressMasterApi.importCsv(file);
            setResult({
                total: res.totalRows,
                imported: res.importedRows,
                errors: res.errors
            });
            setFile(null);
            const input = document.getElementById('csv-file') as HTMLInputElement;
            if (input) input.value = '';
        } catch (err) {
            setError(t('errors.uploadFailed') || 'Failed to upload file');
            console.error(err);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title')}
                subtitle={t('masterDataSubtitle') || "Manage postal codes database"}
            />

            <Section title={t('importCsv') || "Import Data (CSV)"}>
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        Upload a CSV file with columns: <code>cep, logradouro, bairro, cidade, estado</code>.
                    </p>

                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <input
                                id="csv-file"
                                type="file"
                                accept=".csv"
                                onChange={handleFileChange}
                                className="block w-full text-sm text-gray-500
                                    file:mr-4 file:py-2 file:px-4
                                    file:rounded-full file:border-0
                                    file:text-sm file:font-semibold
                                    file:bg-blue-50 file:text-blue-700
                                    hover:file:bg-blue-100"
                            />
                        </div>
                        <button
                            onClick={handleUpload}
                            disabled={!file || uploading}
                            className="px-4 py-2 text-white rounded disabled:opacity-50 transition-colors"
                            style={{ backgroundColor: 'var(--primary-color)' }}
                        >
                            {uploading ? 'Uploading...' : 'Import CSV'}
                        </button>
                    </div>

                    {error && <div className="text-red-500 bg-red-50 p-3 rounded">{error}</div>}

                    {result && (
                        <div className="bg-green-50 p-4 rounded border border-green-200">
                            <h3 className="font-semibold text-green-800 mb-2">Import Result</h3>
                            <div className="grid grid-cols-3 gap-4 text-sm mb-4">
                                <div>Total Rows: <span className="font-bold">{result.total}</span></div>
                                <div>Imported: <span className="font-bold text-green-600">{result.imported}</span></div>
                                <div>Errors: <span className="font-bold text-red-600">{result.errors.length}</span></div>
                            </div>

                            {result.errors.length > 0 && (
                                <div className="mt-4">
                                    <h4 className="font-semibold text-red-700 mb-2">Error Details</h4>
                                    <div className="max-h-40 overflow-y-auto bg-white border rounded p-2 text-xs font-mono">
                                        {result.errors.map((err, idx) => (
                                            <div key={idx} className="border-b last:border-0 py-1">
                                                Line {err.line}: {err.reason}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Section>
        </div>
    );
};
