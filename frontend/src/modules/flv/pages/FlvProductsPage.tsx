import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FolderUp, Pencil, Plus, Power, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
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
    const [productToInactivate, setProductToInactivate] = useState<Product | null>(null);
    const [categoryToRemove, setCategoryToRemove] = useState<Category | null>(null);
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
    const { t } = useTranslation('flv');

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
            alert(t('messages.loadProductsError'));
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
            alert(t('messages.downloadError'));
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
            alert(t('messages.categorySaveError'));
        }
    };

    const handleDeleteCategory = async () => {
        if (!categoryToRemove) return;
        try {
            await apiClient.delete(`/flv/products/categories/${categoryToRemove.id}`);
            setCategoryToRemove(null);
            loadData();
        } catch (err) {
            console.error('Erro ao deletar categoria:', err);
            alert(t('messages.categoryRemoveError'));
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
            alert(t('messages.uploadError'));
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
            alert(editingProduct ? t('messages.productUpdated') : t('messages.productCreated'));
        } catch (err) {
            console.error('Erro ao salvar produto:', err);
            alert(t('messages.productSaveError'));
        }
    };

    const handleInactivateProduct = async () => {
        if (!productToInactivate) return;
        try {
            await apiClient.delete(`/flv/products/${productToInactivate.id}`);
            setProductToInactivate(null);
            loadData();
            alert(t('messages.productInactivated'));
        } catch (err) {
            console.error('Erro ao deletar produto:', err);
            alert(t('messages.productInactivateError'));
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Cadastro de Produtos FLV" hideUser={true} />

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
                            {t('actions.exportProducts')}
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
                        <button className="flv-btn flv-btn-outline" onClick={() => setIsCategoryModalOpen(true)}>
                            {t('actions.manageCategories')}
                        </button>
                        <button className="flv-btn" onClick={handleOpenCreateProduct} disabled={categories.length === 0}>
                            <Plus size={16} style={{ display: 'inline', marginRight: '6px' }} />
                            {t('actions.createProduct')}
                        </button>
                    </div>
                </div>

                {importLog && (
                    <div style={{ backgroundColor: 'rgba(46, 138, 78, 0.08)', border: '1px solid var(--flv-success)', padding: '16px', borderRadius: '8px', marginBottom: '24px' }}>
                        <h4 style={{ color: 'var(--flv-success)', marginBottom: '8px' }}>{t('messages.importSuccess')}</h4>
                        <p style={{ fontSize: '14px' }}>{t('labels.processedProducts')}: <strong>{importLog.count}</strong></p>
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

                {isLoading ? (
                    <div style={{ textAlign: 'center', padding: '40px' }}>{t('loading')}</div>
                ) : (
                    <div className="flv-card-detail">
                        {products.length === 0 ? (
                            <p style={{ textAlign: 'center', color: 'var(--flv-gray-medium)' }}>{t('empty.noProducts')}</p>
                        ) : (
                            <table className="flv-table">
                                <thead>
                                    <tr>
                                        <th>{t('labels.image')}</th>
                                        <th>{t('labels.product')}</th>
                                        <th>{t('labels.category')}</th>
                                        <th>{t('labels.unit')}</th>
                                        <th>{t('labels.boxWeight')}</th>
                                        <th>{t('labels.minMultiple')}</th>
                                        <th>{t('actionsLabel')}</th>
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
                                                    {prod.category?.name || t('labels.noCategory')}
                                                </span>
                                            </td>
                                            <td>{prod.unit}</td>
                                            <td>{Number(prod.boxWeight)} kg</td>
                                            <td>{prod.minMultiple}</td>
                                            <td>
                                                <div className="flv-crud-actions">
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleOpenEditProduct(prod)} title={t('edit')} aria-label={t('edit')}>
                                                        <Pencil size={14} style={{ display: 'inline', marginRight: '6px' }} />
                                                        {t('edit')}
                                                    </button>
                                                    <button className="flv-btn flv-btn-outline" style={{ padding: '6px 12px', fontSize: '12px', borderColor: 'var(--flv-danger)', color: 'var(--flv-danger)' }} onClick={() => setProductToInactivate(prod)} title={t('actions.inactivate')} aria-label={t('actions.inactivate')}>
                                                        <Power size={14} style={{ display: 'inline', marginRight: '6px' }} />
                                                        {t('actions.inactivate')}
                                                    </button>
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
                                            onClick={() => setCategoryToRemove(cat)}
                                        >
                                            {t('actions.remove')}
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

            {/* Modal de confirmação de inativação de produto */}
            {productToInactivate && (
                <div className="flv-modal">
                    <div className="flv-modal-content">
                        <h2 style={{ marginBottom: '16px' }}>{t('confirm.inactivateProductTitle')}</h2>
                        <p style={{ color: 'var(--flv-gray-medium)', marginBottom: '24px' }}>
                            {t('confirm.inactivateProductDescription', { name: productToInactivate?.name || '' })}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button 
                                className="flv-btn flv-btn-outline" 
                                type="button" 
                                onClick={() => setProductToInactivate(null)}
                            >
                                {t('cancel')}
                            </button>
                            <button 
                                className="flv-btn" 
                                style={{ backgroundColor: 'var(--flv-danger)' }} 
                                type="button" 
                                onClick={handleInactivateProduct}
                            >
                                {t('actions.inactivate')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de confirmação de remoção de categoria */}
            {categoryToRemove && (
                <div className="flv-modal">
                    <div className="flv-modal-content">
                        <h2 style={{ marginBottom: '16px' }}>{t('confirm.removeCategoryTitle')}</h2>
                        <p style={{ color: 'var(--flv-gray-medium)', marginBottom: '24px' }}>
                            {t('confirm.removeCategoryDescription', { name: categoryToRemove?.name || '' })}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button 
                                className="flv-btn flv-btn-outline" 
                                type="button" 
                                onClick={() => setCategoryToRemove(null)}
                            >
                                {t('cancel')}
                            </button>
                            <button 
                                className="flv-btn" 
                                style={{ backgroundColor: 'var(--flv-danger)' }} 
                                type="button" 
                                onClick={handleDeleteCategory}
                            >
                                {t('actions.remove')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvProductsPage;
