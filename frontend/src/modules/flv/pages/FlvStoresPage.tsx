import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface Store {
    id: string;
    code: string;
    name: string;
    region: string;
    cd: string;
    manager: string;
}

export const FlvStoresPage: React.FC = () => {
    const [stores, setStores] = useState<Store[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStore, setEditingStore] = useState<Store | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importLog, setImportLog] = useState<{ count: number; warnings: string[] } | null>(null);

    // Form states
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [region, setRegion] = useState('');
    const [cd, setCd] = useState('');
    const [manager, setManager] = useState('');

    const loadStores = async () => {
        setIsLoading(true);
        try {
            const res = await apiClient.get('/flv/stores');
            setStores(res.data || []);
        } catch (err) {
            console.error('Erro ao buscar lojas:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadStores();
    }, []);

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
        downloadFile('/flv/stores/template', 'lojas_template.json');
    };

    const handleExportJson = () => {
        downloadFile('/flv/stores/export', 'lojas_export.json');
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
                const res = await apiClient.post('/flv/stores/import', jsonContent);
                
                setImportLog({
                    count: res.data.importedCount,
                    warnings: res.data.warnings || []
                });
                
                loadStores();
            } catch (err) {
                console.error('Erro na importação do JSON:', err);
                alert('Erro ao processar arquivo JSON. Verifique a formatação do arquivo.');
            } finally {
                setIsImporting(false);
            }
        };
        reader.readAsText(file);
    };

    const handleOpenCreate = () => {
        setEditingStore(null);
        setCode('');
        setName('');
        setRegion('');
        setCd('');
        setManager('');
        setIsModalOpen(true);
    };

    const handleOpenEdit = (store: Store) => {
        setEditingStore(store);
        setCode(store.code);
        setName(store.name);
        setRegion(store.region);
        setCd(store.cd);
        setManager(store.manager);
        setIsModalOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = { code, name, region, cd, manager };

        try {
            if (editingStore) {
                await apiClient.put(`/flv/stores/${editingStore.id}`, payload);
            } else {
                await apiClient.post('/flv/stores', payload);
            }
            setIsModalOpen(false);
            loadStores();
        } catch (err) {
            console.error('Erro ao salvar loja:', err);
            alert('Erro ao salvar. Verifique se o código é único.');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Tem certeza que deseja excluir esta loja?')) return;
        try {
            await apiClient.delete(`/flv/stores/${id}`);
            loadStores();
        } catch (err) {
            console.error('Erro ao deletar loja:', err);
            alert('Não foi possível excluir a loja.');
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Cadastro de Lojas" hideUser={true} />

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
                            ⬆ Exportar Lojas
                        </button>
                        <label className="flv-btn flv-btn-outline" style={{ cursor: 'pointer' }}>
                            {isImporting ? 'Importando...' : '📁 Importar JSON'}
                            <input 
                                type="file" 
                                accept=".json" 
                                onChange={handleImportJson} 
                                style={{ display: 'none' }} 
                                disabled={isImporting}
                            />
                        </label>
                        <button className="flv-btn" onClick={handleOpenCreate}>
                            + Cadastrar Loja
                        </button>
                    </div>
                </div>

                {importLog && (
                    <div style={{ backgroundColor: 'rgba(46, 138, 78, 0.08)', border: '1px solid var(--flv-success)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                        <h4 style={{ color: 'var(--flv-success)', marginBottom: '8px' }}>✓ Importação concluída com sucesso!</h4>
                        <p style={{ fontSize: '14px' }}>Total de lojas processadas: <strong>{importLog.count}</strong></p>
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

                {isLoading ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>Carregando...</div>
                ) : (
                    <div className="flv-card-detail">
                        {stores.length === 0 ? (
                            <p style={{ textAlign: 'center', color: 'var(--flv-gray-medium)' }}>Nenhuma loja cadastrada.</p>
                        ) : (
                            <table className="flv-table">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Nome</th>
                                        <th>Região</th>
                                        <th>CD</th>
                                        <th>Gestor</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {stores.map(store => (
                                        <tr key={store.id}>
                                            <td><span className="flv-badge-code">{store.code}</span></td>
                                            <td style={{ fontWeight: '700' }}>{store.name}</td>
                                            <td>{store.region}</td>
                                            <td>{store.cd}</td>
                                            <td>{store.manager}</td>
                                            <td>
                                                <div className="flv-crud-actions">
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleOpenEdit(store)}>Editar</button>
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--flv-danger)', color: 'var(--flv-danger)' }} onClick={() => handleDelete(store.id)}>Excluir</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}
            </div>

            {/* Modal de cadastro/edição */}
            {isModalOpen && (
                <div className="flv-modal">
                    <div className="flv-modal-content">
                        <h2 style={{ marginBottom: '24px' }}>{editingStore ? 'Editar Loja' : 'Cadastrar Nova Loja'}</h2>
                        <form onSubmit={handleSave}>
                            <div className="flv-form-group">
                                <label>Código da Loja</label>
                                <input 
                                    className="flv-form-control" 
                                    type="text" 
                                    value={code} 
                                    onChange={e => setCode(e.target.value)} 
                                    required 
                                    disabled={!!editingStore} 
                                    placeholder="Ex: D14"
                                />
                            </div>
                            <div className="flv-form-group">
                                <label>Nome da Loja</label>
                                <input 
                                    className="flv-form-control" 
                                    type="text" 
                                    value={name} 
                                    onChange={e => setName(e.target.value)} 
                                    required 
                                    placeholder="Ex: Loja Centro"
                                />
                            </div>
                            <div className="flv-form-group">
                                <label>Região</label>
                                <input 
                                    className="flv-form-control" 
                                    type="text" 
                                    value={region} 
                                    onChange={e => setRegion(e.target.value)} 
                                    required 
                                    placeholder="Ex: São Paulo"
                                />
                            </div>
                            <div className="flv-form-group">
                                <label>Centro de Distribuição (CD)</label>
                                <input 
                                    className="flv-form-control" 
                                    type="text" 
                                    value={cd} 
                                    onChange={e => setCd(e.target.value)} 
                                    required 
                                    placeholder="Ex: CD-02"
                                />
                            </div>
                            <div className="flv-form-group">
                                <label>Gestor (Nome completo)</label>
                                <input 
                                    className="flv-form-control" 
                                    type="text" 
                                    value={manager} 
                                    onChange={e => setManager(e.target.value)} 
                                    required 
                                    placeholder="Ex: Carlos Silva"
                                />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '32px' }}>
                                <button className="flv-btn flv-btn-outline" type="button" onClick={() => setIsModalOpen(false)}>Cancelar</button>
                                <button className="flv-btn" type="submit">Salvar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvStoresPage;
