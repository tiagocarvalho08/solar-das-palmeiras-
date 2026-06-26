import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface Category {
    id: string;
    name: string;
    color: string;
}

interface Product {
    id: string;
    name: string;
    categoryId: string;
    category?: Category;
    unit: string;
    boxWeight: number;
    photoUrl: string | null;
    minMultiple: number;
}

export const FlvProductsPage: React.FC = () => {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importLog, setImportLog] = useState<{ count: number; warnings: string[] } | null>(null);

    // Product form states
    const [name, setName] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [unit, setUnit] = useState('cx');
    const [boxWeight, setBoxWeight] = useState(1.0);
    const [photoUrl, setPhotoUrl] = useState('');
    const [minMultiple, setMinMultiple] = useState(1);
    const [isUploading, setIsUploading] = useState(false);

    // Category form states
    const [catName, setCatName] = useState('');
    const [catColor, setCatColor] = useState('#2c5aa0');

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [prodRes, catRes] = await Promise.all([
                apiClient.get('/flv/products'),
                apiClient.get('/flv/products/categories')
            ]);
            setProducts(prodRes.data || []);
            setCategories(catRes.data || []);
        } catch (err) {
            console.error('Erro ao buscar dados:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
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
        downloadFile('/flv/products/template', 'produtos_template.json');
    };

    const handleExportJson = () => {
        downloadFile('/flv/products/export', 'produtos_export.json');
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
                const res = await apiClient.post('/flv/products/import', jsonContent);
                
                setImportLog({
                    count: res.data.importedCount,
                    warnings: res.data.warnings || []
                });
                
                loadData();
            } catch (err) {
                console.error('Erro na importação do JSON:', err);
                alert('Erro ao processar arquivo JSON. Verifique a formatação do arquivo.');
            } finally {
                setIsImporting(false);
            }
        };
        reader.readAsText(file);
    };

    // --- CATEGORY ACTIONS ---
    const handleSaveCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await apiClient.post('/flv/products/categories', { name: catName, color: catColor });
            setIsCategoryModalOpen(false);
            setCatName('');
            loadData();
        } catch (err) {
            console.error('Erro ao salvar categoria:', err);
            alert('Erro ao salvar categoria.');
        }
    };

    const handleDeleteCategory = async (id: string) => {
        if (!window.confirm('Tem certeza que deseja excluir esta categoria? Os produtos a ela associados podem bloquear a exclusão.')) return;
        try {
            await apiClient.delete(`/flv/products/categories/${id}`);
            loadData();
        } catch (err) {
            console.error('Erro ao deletar categoria:', err);
            alert('Não foi possível excluir a categoria.');
        }
    };

    // --- PRODUCT ACTIONS ---
    const handleOpenCreateProduct = () => {
        setEditingProduct(null);
        setName('');
        setCategoryId(categories[0]?.id || '');
        setUnit('cx');
        setBoxWeight(1.0);
        setPhotoUrl('');
        setMinMultiple(1);
        setIsProductModalOpen(true);
    };

    const handleOpenEditProduct = (prod: Product) => {
        setEditingProduct(prod);
        setName(prod.name);
        setCategoryId(prod.categoryId);
        setUnit(prod.unit);
        setBoxWeight(Number(prod.boxWeight));
        setPhotoUrl(prod.photoUrl || '');
        setMinMultiple(prod.minMultiple);
        setIsProductModalOpen(true);
    };

    const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await apiClient.post('/flv/products/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            setPhotoUrl(res.data.url);
        } catch (err) {
            console.error('Erro ao fazer upload da foto:', err);
            alert('Erro ao fazer upload da imagem.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleSaveProduct = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name,
            categoryId,
            unit,
            boxWeight: Number(boxWeight),
            photoUrl: photoUrl || undefined,
            minMultiple: Number(minMultiple)
        };

        try {
            if (editingProduct) {
                await apiClient.put(`/flv/products/${editingProduct.id}`, payload);
            } else {
                await apiClient.post('/flv/products', payload);
            }
            setIsProductModalOpen(false);
            loadData();
        } catch (err) {
            console.error('Erro ao salvar produto:', err);
            alert('Erro ao salvar produto.');
        }
    };

    const handleDeleteProduct = async (id: string) => {
        if (!window.confirm('Tem certeza que deseja excluir este produto?')) return;
        try {
            await apiClient.delete(`/flv/products/${id}`);
            loadData();
        } catch (err) {
            console.error('Erro ao deletar produto:', err);
            alert('Não foi possível excluir o produto.');
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Cadastro de Produtos FLV" hideUser={true} />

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
                            ⬆ Exportar Produtos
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
                        <button className="flv-btn flv-btn-outline" onClick={() => setIsCategoryModalOpen(true)}>
                            Gerenciar Categorias
                        </button>
                        <button className="flv-btn" onClick={handleOpenCreateProduct} disabled={categories.length === 0}>
                            + Cadastrar Produto
                        </button>
                    </div>
                </div>

                {importLog && (
                    <div style={{ backgroundColor: 'rgba(46, 138, 78, 0.08)', border: '1px solid var(--flv-success)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                        <h4 style={{ color: 'var(--flv-success)', marginBottom: '8px' }}>✓ Importação concluída com sucesso!</h4>
                        <p style={{ fontSize: '14px' }}>Total de produtos processados: <strong>{importLog.count}</strong></p>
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
                        {products.length === 0 ? (
                            <p style={{ textAlign: 'center', color: 'var(--flv-gray-medium)' }}>Nenhum produto cadastrado.</p>
                        ) : (
                            <table className="flv-table">
                                <thead>
                                    <tr>
                                        <th>Imagem</th>
                                        <th>Produto</th>
                                        <th>Categoria</th>
                                        <th>Unidade</th>
                                        <th>Peso por Caixa</th>
                                        <th>Múltiplo Mín.</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map(prod => (
                                        <tr key={prod.id}>
                                            <td>
                                                <img 
                                                    className="flv-thumbnail" 
                                                    src={prod.photoUrl ? prod.photoUrl : 'https://placehold.co/100x100?text=FLV'} 
                                                    alt={prod.name} 
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=FLV';
                                                    }}
                                                />
                                            </td>
                                            <td style={{ fontWeight: '700' }}>{prod.name}</td>
                                            <td>
                                                <span 
                                                    style={{ 
                                                        backgroundColor: prod.category?.color || '#2c5aa0',
                                                        color: '#fff',
                                                        padding: '4px 8px',
                                                        borderRadius: '6px',
                                                        fontSize: '11px',
                                                        fontWeight: '700'
                                                    }}
                                                >
                                                    {prod.category?.name || 'Sem Categoria'}
                                                </span>
                                            </td>
                                            <td>{prod.unit}</td>
                                            <td>{Number(prod.boxWeight)} kg</td>
                                            <td>{prod.minMultiple}</td>
                                            <td>
                                                <div className="flv-crud-actions">
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleOpenEditProduct(prod)}>Editar</button>
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--flv-danger)', color: 'var(--flv-danger)' }} onClick={() => handleDeleteProduct(prod.id)}>Excluir</button>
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

            {/* Modal de categorias */}
            {isCategoryModalOpen && (
                <div className="flv-modal">
                    <div className="flv-modal-content" style={{ maxWidth: '600px' }}>
                        <h2 style={{ marginBottom: '16px' }}>Categorias de Abastecimento</h2>
                        
                        <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '24px', border: '1px solid var(--flv-gray-light)', padding: '12px', borderRadius: '8px' }}>
                            <ul style={{ listStyle: 'none', padding: 0 }}>
                                {categories.map(cat => (
                                    <li key={cat.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #eee' }}>
                                        <span style={{ fontWeight: '700', color: cat.color }}>● {cat.name}</span>
                                        <button 
                                            style={{ color: 'var(--flv-danger)', border: 'none', background: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}
                                            onClick={() => handleDeleteCategory(cat.id)}
                                        >
                                            Remover
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <form onSubmit={handleSaveCategory} style={{ borderTop: '1px solid var(--flv-gray-light)', paddingTop: '16px' }}>
                            <h4 style={{ marginBottom: '12px' }}>Nova Categoria</h4>
                            <div className="flv-form-group">
                                <label>Nome</label>
                                <input className="flv-form-control" type="text" value={catName} onChange={e => setCatName(e.target.value)} required placeholder="Ex: Frutas Secas" />
                            </div>
                            <div className="flv-form-group">
                                <label>Cor da Badge</label>
                                <input className="flv-form-control" type="color" value={catColor} onChange={e => setCatColor(e.target.value)} style={{ height: '40px', padding: '2px' }} />
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                                <button className="flv-btn flv-btn-outline" type="button" onClick={() => setIsCategoryModalOpen(false)}>Fechar</button>
                                <button className="flv-btn" type="submit">Cadastrar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal de cadastro/edição de produtos */}
            {isProductModalOpen && (
                <div className="flv-modal">
                    <div className="flv-modal-content">
                        <h2 style={{ marginBottom: '24px' }}>{editingProduct ? 'Editar Produto' : 'Cadastrar Produto'}</h2>
                        <form onSubmit={handleSaveProduct}>
                            <div className="flv-form-group">
                                <label>Nome do Produto</label>
                                <input className="flv-form-control" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Ex: Banana Prata" />
                            </div>

                            <div className="flv-form-group">
                                <label>Categoria</label>
                                <select className="flv-form-control" value={categoryId} onChange={e => setCategoryId(e.target.value)} required>
                                    <option value="" disabled>Selecione uma categoria</option>
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div className="flv-form-group">
                                    <label>Unidade</label>
                                    <input className="flv-form-control" type="text" value={unit} onChange={e => setUnit(e.target.value)} required placeholder="Ex: cx, kg, un" />
                                </div>
                                <div className="flv-form-group">
                                    <label>Peso da Caixa (kg)</label>
                                    <input className="flv-form-control" type="number" step="0.01" value={boxWeight} onChange={e => setBoxWeight(Number(e.target.value))} required />
                                </div>
                            </div>

                            <div className="flv-form-group">
                                <label>Múltiplo Mínimo de Pedido</label>
                                <input className="flv-form-control" type="number" min="1" value={minMultiple} onChange={e => setMinMultiple(Number(e.target.value))} required />
                            </div>

                            <div className="flv-form-group">
                                <label>Foto do Produto</label>
                                <input className="flv-form-control" type="file" accept="image/*" onChange={handleUploadPhoto} />
                                {isUploading && <span style={{ fontSize: '12px', color: 'var(--flv-primary)' }}>Fazendo upload...</span>}
                                {photoUrl && (
                                    <div style={{ marginTop: '10px' }}>
                                        <img src={photoUrl} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--flv-gray-light)' }} />
                                    </div>
                                )}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '32px' }}>
                                <button className="flv-btn flv-btn-outline" type="button" onClick={() => setIsProductModalOpen(false)}>Cancelar</button>
                                <button className="flv-btn" type="submit">Salvar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvProductsPage;
