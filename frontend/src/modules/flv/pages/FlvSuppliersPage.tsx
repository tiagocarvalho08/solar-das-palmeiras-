import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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

    const loadSuppliers = async (q?: string) => {
        setIsLoading(true);
        try {
            const endpoint = q ? `/flv/suppliers?q=${encodeURIComponent(q)}` : '/flv/suppliers';
            const res = await apiClient.get(endpoint);
            setSuppliers(res.data || []);
        } catch (err) {
            console.error('Erro ao buscar fornecedores:', err);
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
            alert('Erro ao baixar o arquivo.');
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
            } catch (err) {
                console.error('Erro na importação do JSON:', err);
                alert('Erro ao processar arquivo JSON. Verifique a formatação do arquivo.');
            } finally {
                setIsImporting(false);
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Gestão de Fornecedores FLV" hideUser={true} />

            <div className="flv-content">
                <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <Link to="/flv/dashboard" className="flv-btn flv-btn-outline" style={{ padding: '8px 16px', borderRadius: '20px' }}>
                        ← Voltar ao dashboard
                    </Link>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        <button className="flv-btn flv-btn-outline" onClick={handleDownloadTemplate}>
                            ⬇ Baixar Template JSON
                        </button>
                        <button className="flv-btn flv-btn-outline" onClick={handleExportJson}>
                            ⬆ Exportar Fornecedores
                        </button>
                        <label className="flv-btn" style={{ cursor: 'pointer' }}>
                            {isImporting ? 'Importando...' : '📁 Importar JSON'}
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
                        <h4 style={{ color: 'var(--flv-success)', marginBottom: '8px' }}>✓ Importação concluída com sucesso!</h4>
                        <p style={{ fontSize: '14px' }}>Total de fornecedores processados: <strong>{importLog.count}</strong></p>
                        {importLog.warnings.length > 0 && (
                            <div style={{ marginTop: '12px' }}>
                                <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--flv-warning)' }}>Avisos importantes:</span>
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
                            placeholder="Buscar por nome do fornecedor ou CNPJ..." 
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        <button className="flv-btn" type="submit" style={{ borderRadius: '24px' }}>Buscar</button>
                    </form>

                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px' }}>Carregando...</div>
                    ) : (
                        <table className="flv-table">
                            <thead>
                                <tr>
                                    <th>Nome / Razão Social</th>
                                    <th>CNPJ</th>
                                    <th>E-mail</th>
                                    <th>Telefone</th>
                                </tr>
                            </thead>
                            <tbody>
                                {suppliers.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--flv-gray-medium)', padding: '24px' }}>
                                            Nenhum fornecedor encontrado.
                                        </td>
                                    </tr>
                                ) : (
                                    suppliers.map(sup => (
                                        <tr key={sup.id}>
                                            <td style={{ fontWeight: '700' }}>{sup.name}</td>
                                            <td>{sup.cnpj || '—'}</td>
                                            <td>{sup.email || '—'}</td>
                                            <td>{sup.phone || '—'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FlvSuppliersPage;
