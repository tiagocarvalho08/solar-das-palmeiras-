import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FolderUp, Power, Search, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface Supplier {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    cnpj: string | null;
}

export const FlvSuppliersPage: React.FC = () => {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isImporting, setIsImporting] = useState(false);
    const [importLog, setImportLog] = useState<{ count: number; warnings: string[] } | null>(null);
    const [supplierToInactivate, setSupplierToInactivate] = useState<Supplier | null>(null);
    const { t } = useTranslation('flv');

    const loadSuppliers = async (q?: string) => {
        setIsLoading(true);
        try {
            const endpoint = q ? `/flv/suppliers?q=${encodeURIComponent(q)}` : '/flv/suppliers';
            const res = await apiClient.get(endpoint);
            setSuppliers(res.data || []);
        } catch (err) {
            console.error('Erro ao buscar fornecedores:', err);
            alert(t('messages.loadSuppliersError'));
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadSuppliers();
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        loadSuppliers(searchQuery);
    };

    const downloadFile = async (url: string, filename: string) => {
        try {
            const res = await apiClient.get(url, { responseType: 'blob' });
            const blob = new Blob([res.data], { type: 'application/json' });
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (err) {
            console.error('Erro ao baixar o arquivo:', err);
            alert(t('messages.downloadError'));
        }
    };

    const handleDownloadTemplate = () => {
        downloadFile('/flv/suppliers/template', 'fornecedores_template.json');
    };

    const handleExportJson = () => {
        downloadFile('/flv/suppliers/export', 'fornecedores_export.json');
    };

    const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsImporting(true);
        setImportLog(null);

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const jsonContent = JSON.parse(event.target?.result as string);
                const res = await apiClient.post('/flv/suppliers/import', jsonContent);
                
                setImportLog({
                    count: res.data.importedCount,
                    warnings: res.data.warnings || []
                });
                
                loadSuppliers();
                alert(t('messages.importSuccess'));
            } catch (err) {
                console.error('Erro na importação do JSON:', err);
                alert(t('messages.importJsonError'));
            } finally {
                setIsImporting(false);
            }
        };
        reader.readAsText(file);
    };

    const handleInactivateSupplier = async () => {
        if (!supplierToInactivate) return;

        try {
            await apiClient.delete(`/flv/suppliers/${supplierToInactivate.id}`);
            setSupplierToInactivate(null);
            loadSuppliers(searchQuery);
            alert(t('messages.supplierInactivated'));
        } catch (err) {
            console.error('Erro ao inativar fornecedor:', err);
            alert(t('messages.supplierInactivateError'));
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Gestão de Fornecedores FLV" hideUser={true} />

            <div className="flv-content">
                <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <Link to="/flv/dashboard">
                        <button className="flv-btn flv-btn-outline" style={{ padding: '8px 16px', borderRadius: '20px' }}>
                            <ArrowLeft size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {t('actions.backToDashboard')}
                        </button>
                    </Link>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <button className="flv-btn flv-btn-outline" onClick={handleDownloadTemplate}>
                            <Download size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {t('actions.downloadTemplate')}
                        </button>
                        <button className="flv-btn flv-btn-outline" onClick={handleExportJson}>
                            <Upload size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {t('actions.exportSuppliers')}
                        </button>
                        <label className="flv-btn flv-btn-outline" style={{ cursor: 'pointer' }}>
                            <FolderUp size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {isImporting ? t('actions.importing') : t('actions.importJson')}
                            <input 
                                type="file" 
                                accept=".json" 
                                onChange={handleImportJson} 
                                style={{ display: 'none' }} 
                                disabled={isImporting}
                            />
                        </label>
                    </div>
                </div>

                {importLog && (
                    <div style={{ backgroundColor: 'rgba(46, 138, 78, 0.08)', border: '1px solid var(--flv-success)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                        <h4 style={{ color: 'var(--flv-success)', marginBottom: '8px' }}>{t('messages.importSuccess')}</h4>
                        <p style={{ fontSize: '14px' }}>{t('labels.processedSuppliers')}: <strong>{importLog.count}</strong></p>
                        {importLog.warnings.length > 0 && (
                            <div style={{ marginTop: '12px' }}>
                                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--flv-warning)' }}>{t('labels.warnings')}:</span>
                                <ul style={{ fontSize: '12px', color: 'var(--flv-gray-medium)', paddingLeft: '20px', marginTop: '4px' }}>
                                    {importLog.warnings.map((w, idx) => <li key={idx}>{w}</li>)}
                                </ul>
                            </div>
                        )}
                    </div>
                )}

                <div className="flv-card-detail">
                    <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                        <input 
                            className="flv-form-control" 
                            style={{ flex: 1, borderRadius: '24px' }} 
                            type="text" 
                            placeholder={t('placeholders.searchSupplier')} 
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        <button className="flv-btn" type="submit" style={{ borderRadius: '24px' }}>
                            <Search size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {t('actions.search')}
                        </button>
                    </form>

                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px' }}>{t('loading')}</div>
                    ) : (
                        <table className="flv-table">
                            <thead>
                                <tr>
                                    <th>{t('labels.legalName')}</th>
                                    <th>CNPJ</th>
                                    <th>{t('labels.email')}</th>
                                    <th>{t('labels.phone')}</th>
                                    <th>{t('actionsLabel')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suppliers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--flv-gray-medium)', padding: '24px' }}>
                                            {t('empty.noSuppliers')}
                                        </td>
                                    </tr>
                                ) : (
                                    suppliers.map(sup => (
                                        <tr key={sup.id}>
                                            <td style={{ fontWeight: '700' }}>{sup.name}</td>
                                            <td>{sup.cnpj || '—'}</td>
                                            <td>{sup.email || '—'}</td>
                                            <td>{sup.phone || '—'}</td>
                                            <td>
                                                <button 
                                                    className="flv-btn flv-btn-outline" 
                                                    style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--flv-danger)', color: 'var(--flv-danger)' }} 
                                                    onClick={() => setSupplierToInactivate(sup)} 
                                                    title={t('actions.inactivate')}
                                                >
                                                    <Power size={14} style={{ display: 'inline', marginRight: '6px' }} />
                                                    {t('actions.inactivate')}
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal de confirmação de inativação de fornecedor */}
            {supplierToInactivate && (
                <div className="flv-modal">
                    <div className="flv-modal-content">
                        <h2 style={{ marginBottom: '16px' }}>{t('confirm.inactivateSupplierTitle')}</h2>
                        <p style={{ color: 'var(--flv-gray-medium)', marginBottom: '24px' }}>
                            {t('confirm.inactivateSupplierDescription', { name: supplierToInactivate?.name || '' })}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button 
                                className="flv-btn flv-btn-outline" 
                                type="button" 
                                onClick={() => setSupplierToInactivate(null)}
                            >
                                {t('cancel')}
                            </button>
                            <button 
                                className="flv-btn" 
                                style={{ backgroundColor: 'var(--flv-danger)' }} 
                                type="button" 
                                onClick={handleInactivateSupplier}
                            >
                                {t('actions.inactivate')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvSuppliersPage;
