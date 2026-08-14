import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface StoreOrderItem {
    id: string;
    productId: string;
    product: {
        name: string;
        unit: string;
        boxWeight: number;
        photoUrl: string | null;
        category: {
            name: string;
            color: string;
        };
    };
    suggestedQty: number;
    orderedQty: number | null;
    status: 'PENDENTE' | 'CONFIRMADO' | 'CANCELADO';
    projection?: {
        currentStock: number;
        avgConsumption: number;
        alert: string | null;
        points: Array<{
            date: string;
            stock: number;
            consumption: number;
            isProjection: boolean;
        }>;
    };
}

interface Store {
    code: string;
    name: string;
    region: string;
    cd: string;
    manager: string;
}

interface StoreOrderData {
    id: string;
    storeId: string;
    status: string;
    store: Store;
    items: StoreOrderItem[];
}

interface ConsumptionHistoryPoint {
    date: string;
    stock: number;
    consumption: number;
}

interface ConsumptionHistoryItem {
    productId: string;
    productName: string;
    categoryName: string;
    unit: string;
    currentStock: number;
    avgConsumption: number;
    latestDate: string;
    points: ConsumptionHistoryPoint[];
}

interface HistoryImportResult {
    linha: number | string;
    status: string;
    productId: string;
    productName: string;
    date: string;
    currentStock: number | string;
    historicConsumption: number | string;
    message: string;
}

interface StoreStockItem {
    productId: string;
    productName: string;
    categoryName: string;
    unit: string;
    currentStock: number;
    historicConsumption: number;
    latestDate: string | null;
}

interface StockImportResult {
    linha: number | string;
    status: string;
    productId: string;
    productName: string;
    currentStock: number | string;
    date: string;
    message: string;
}

export const FlvStoreDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const [orderData, setOrderData] = useState<StoreOrderData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState<'TODOS' | 'CONFIRMADO' | 'CANCELADO' | 'PENDENTE'>('TODOS');
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [isHistoryImporting, setIsHistoryImporting] = useState(false);
    const [isRecalculatingSuggestions, setIsRecalculatingSuggestions] = useState(false);
    const [recalculateMessage, setRecalculateMessage] = useState<string | null>(null);
    const [historyImportLog, setHistoryImportLog] = useState<{ count: number; deletedCount: number; warnings: string[]; results: HistoryImportResult[] } | null>(null);
    const [historyItems, setHistoryItems] = useState<ConsumptionHistoryItem[]>([]);
    const [isStockOpen, setIsStockOpen] = useState(false);
    const [isStockLoading, setIsStockLoading] = useState(false);
    const [isStockSaving, setIsStockSaving] = useState(false);
    const [isStockImporting, setIsStockImporting] = useState(false);
    const [stockItems, setStockItems] = useState<StoreStockItem[]>([]);
    const [stockDirtyProductIds, setStockDirtyProductIds] = useState<Set<string>>(new Set());
    const [stockMessage, setStockMessage] = useState<string | null>(null);
    const [stockImportLog, setStockImportLog] = useState<{ count: number; warnings: string[]; results: StockImportResult[] } | null>(null);

    const loadOrderDetail = async (showLoading = true) => {
        if (!id) return;
        if (showLoading) setIsLoading(true);
        try {
            const activeCycleRes = await apiClient.get('/flv/cycles/active');
            if (activeCycleRes.data) {
                const res = await apiClient.get(`/flv/store-orders?cycleId=${activeCycleRes.data.id}&storeId=${id}`);
                setOrderData(res.data);
            }
        } catch (err) {
            console.error('Erro ao carregar detalhes da loja:', err);
        } finally {
            if (showLoading) setIsLoading(false);
        }
    };

    useEffect(() => {
        loadOrderDetail();
    }, [id]);

    const loadConsumptionHistory = async () => {
        if (!id) return;
        setIsHistoryOpen(true);
        setHistoryImportLog(null);
        setIsHistoryLoading(true);
        try {
            const res = await apiClient.get(`/flv/store-orders/history/${id}`);
            setHistoryItems(res.data);
        } catch (err) {
            console.error('Erro ao carregar histórico de consumo:', err);
            setHistoryItems([]);
        } finally {
            setIsHistoryLoading(false);
        }
    };

    const downloadHistoryFile = async (url: string, filename: string) => {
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
            console.error('Erro ao baixar histórico de consumo:', err);
            alert('Erro ao baixar o arquivo.');
        }
    };

    const handleDownloadHistoryTemplate = () => {
        if (!id) return;
        downloadHistoryFile(`/flv/store-orders/history/${id}/template`, `historico_consumo_${orderData?.store.code || 'loja'}_modelo.json`);
    };

    const handleExportHistory = () => {
        if (!id) return;
        downloadHistoryFile(`/flv/store-orders/history/${id}/export`, `historico_consumo_${orderData?.store.code || 'loja'}.json`);
    };

    const loadStoreStock = async () => {
        if (!id) return;
        setIsStockOpen(true);
        setStockImportLog(null);
        setStockMessage(null);
        setIsStockLoading(true);
        try {
            const res = await apiClient.get(`/flv/store-orders/stock/${id}`);
            setStockItems(res.data);
            setStockDirtyProductIds(new Set());
        } catch (err) {
            console.error('Erro ao carregar estoque da loja:', err);
            setStockItems([]);
            setStockMessage('Não foi possível carregar o estoque desta loja.');
        } finally {
            setIsStockLoading(false);
        }
    };

    const handleDownloadStockTemplate = () => {
        if (!id) return;
        downloadHistoryFile(`/flv/store-orders/stock/${id}/template`, `estoque_${orderData?.store.code || 'loja'}_modelo.json`);
    };

    const handleExportStock = () => {
        if (!id) return;
        downloadHistoryFile(`/flv/store-orders/stock/${id}/export`, `estoque_${orderData?.store.code || 'loja'}.json`);
    };

    const handleStockChange = (productId: string, value: string) => {
        const nextValue = value === '' ? 0 : Number(value);
        setStockItems(currentItems => currentItems.map(item => (
            item.productId === productId
                ? { ...item, currentStock: Number.isFinite(nextValue) ? nextValue : item.currentStock }
                : item
        )));
        setStockDirtyProductIds(current => {
            const next = new Set(current);
            next.add(productId);
            return next;
        });
    };

    const handleSaveStock = async () => {
        if (!id) return;
        const changedItems = stockItems.filter(item => stockDirtyProductIds.has(item.productId));
        if (changedItems.length === 0) {
            setStockMessage('Nenhuma alteração de estoque para salvar.');
            return;
        }

        setIsStockSaving(true);
        setStockMessage(null);
        try {
            const payload = changedItems.map(item => ({
                productId: item.productId,
                productName: item.productName,
                currentStock: item.currentStock
            }));
            const res = await apiClient.put(`/flv/store-orders/stock/${id}`, payload);
            setStockImportLog({
                count: res.data.updatedCount,
                warnings: res.data.warnings || [],
                results: res.data.results || []
            });
            setStockMessage(`${res.data.updatedCount} estoques atualizados.`);
            await loadOrderDetail(false);
            const stockRes = await apiClient.get(`/flv/store-orders/stock/${id}`);
            setStockItems(stockRes.data);
            setStockDirtyProductIds(new Set());
        } catch (err) {
            console.error('Erro ao salvar estoque:', err);
            setStockMessage('Não foi possível salvar o estoque.');
        } finally {
            setIsStockSaving(false);
        }
    };

    const handleImportStock = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !id) return;

        setIsStockImporting(true);
        setStockImportLog(null);
        setStockMessage(null);

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const jsonContent = JSON.parse(event.target?.result as string);
                const res = await apiClient.post(`/flv/store-orders/stock/${id}/import`, jsonContent);
                setStockImportLog({
                    count: res.data.importedCount,
                    warnings: res.data.warnings || [],
                    results: res.data.results || []
                });
                setStockMessage(`${res.data.importedCount} estoques importados.`);
                downloadStockImportReport(res.data.results || [], orderData?.store.code || 'loja');
                const stockRes = await apiClient.get(`/flv/store-orders/stock/${id}`);
                setStockItems(stockRes.data);
                setStockDirtyProductIds(new Set());
                await loadOrderDetail(false);
            } catch (err) {
                console.error('Erro na importação do estoque:', err);
                const message = (err as any)?.response?.data?.message || (err as Error)?.message || 'Erro desconhecido ao importar estoque.';
                const errorResults = (err as any)?.response?.data?.results || [{
                    linha: '',
                    status: 'ERRO',
                    productId: '',
                    productName: '',
                    currentStock: '',
                    date: '',
                    message: Array.isArray(message) ? message.join(' | ') : message
                }];
                setStockImportLog({
                    count: 0,
                    warnings: [Array.isArray(message) ? message.join(' | ') : message],
                    results: errorResults
                });
                setStockMessage('Importação não aplicada. Um relatório CSV com o erro foi baixado.');
                downloadStockImportReport(errorResults, orderData?.store.code || 'loja');
            } finally {
                setIsStockImporting(false);
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    };

    const handleImportHistory = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !id) return;

        setIsHistoryImporting(true);
        setHistoryImportLog(null);

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const jsonContent = JSON.parse(event.target?.result as string);
                const res = await apiClient.post(`/flv/store-orders/history/${id}/import`, jsonContent);
                setHistoryImportLog({
                    count: res.data.importedCount,
                    deletedCount: res.data.deletedCount || 0,
                    warnings: res.data.warnings || [],
                    results: res.data.results || []
                });
                downloadHistoryImportReport(res.data.results || [], orderData?.store.code || 'loja');
                const historyRes = await apiClient.get(`/flv/store-orders/history/${id}`);
                setHistoryItems(historyRes.data);
            } catch (err) {
                console.error('Erro na importação do histórico:', err);
                const message = (err as any)?.response?.data?.message || (err as Error)?.message || 'Erro desconhecido ao importar histórico.';
                const errorResults = (err as any)?.response?.data?.results || [{
                    linha: '',
                    status: 'ERRO',
                    productId: '',
                    productName: '',
                    date: '',
                    currentStock: '',
                    historicConsumption: '',
                    message: Array.isArray(message) ? message.join(' | ') : message
                }];

                setHistoryImportLog({
                    count: 0,
                    deletedCount: 0,
                    warnings: [Array.isArray(message) ? message.join(' | ') : message],
                    results: errorResults
                });
                downloadHistoryImportReport(errorResults, orderData?.store.code || 'loja');
                alert('Importação não aplicada. Um relatório CSV com o erro foi baixado.');
            } finally {
                setIsHistoryImporting(false);
                e.target.value = '';
            }
        };
        reader.readAsText(file);
    };

    const handleRecalculateSuggestions = async () => {
        if (!orderData) return;
        if (!window.confirm('Recalcular as sugestões pendentes desta loja usando o histórico de consumo atualizado? Itens confirmados ou cancelados serão preservados.')) {
            return;
        }

        setIsRecalculatingSuggestions(true);
        setRecalculateMessage(null);
        try {
            const res = await apiClient.post(`/flv/store-orders/${orderData.id}/recalculate-suggestions`);
            setOrderData(res.data.order);
            setRecalculateMessage(`${res.data.recalculatedCount} sugestões recalculadas. ${res.data.preservedCount} itens preservados.`);
        } catch (err) {
            console.error('Erro ao recalcular sugestões:', err);
            alert('Não foi possível recalcular as sugestões desta loja.');
        } finally {
            setIsRecalculatingSuggestions(false);
        }
    };

    const escapeCsvValue = (value: unknown) => {
        const text = String(value ?? '');
        return `"${text.replace(/"/g, '""')}"`;
    };

    const downloadHistoryImportReport = (results: HistoryImportResult[], storeCode: string) => {
        const rows = results.length > 0 ? results : [];
        const headers = ['linha', 'status', 'productId', 'productName', 'date', 'currentStock', 'historicConsumption', 'message'];
        const csv = [
            headers.join(';'),
            ...rows.map(row => headers.map(header => escapeCsvValue((row as any)[header])).join(';'))
        ].join('\n');

        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.setAttribute('download', `relatorio_import_historico_${storeCode}_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
    };

    const downloadStockImportReport = (results: StockImportResult[], storeCode: string) => {
        const rows = results.length > 0 ? results : [];
        const headers = ['linha', 'status', 'productId', 'productName', 'currentStock', 'date', 'message'];
        const csv = [
            headers.join(';'),
            ...rows.map(row => headers.map(header => escapeCsvValue((row as any)[header])).join(';'))
        ].join('\n');

        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.setAttribute('download', `relatorio_import_estoque_${storeCode}_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
    };

    if (isLoading) {
        return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--flv-bg)' }}>Carregando detalhes...</div>;
    }

    if (!orderData) {
        return (
            <div className="flv-container">
                <FlvHeader title="Erro" hideUser={true} />
                <div className="flv-content" style={{ textAlign: 'center', padding: '40px' }}>
                    <h3>Pedido da loja não encontrado para o ciclo ativo.</h3>
                    <Link to="/flv/dashboard" className="flv-btn" style={{ marginTop: '20px' }}>Voltar ao Dashboard</Link>
                </div>
            </div>
        );
    }

    const { store, items } = orderData;

    // Contadores
    const totalItems = items.length;
    const confirmedItems = items.filter(item => item.status === 'CONFIRMADO').length;
    const canceledItems = items.filter(item => item.status === 'CANCELADO').length;
    const pendingItems = items.filter(item => item.status === 'PENDENTE').length;

    // Filtro
    const filteredItems = items.filter(item => {
        if (activeFilter === 'TODOS') return true;
        return item.status === activeFilter;
    });

    const getStatusLabel = (status: string) => {
        if (status === 'CONCLUIDO') return '100% Concluído';
        if (status === 'EM_ANDAMENTO') return 'Em andamento';
        return 'Pendente';
    };

    const formatHistoryDate = (dateStr: string) => {
        try {
            return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Detalhes da Loja" hideUser={true} />

            <div className="flv-content">
                <div style={{ marginBottom: '24px' }}>
                    <Link to="/flv/dashboard" className="flv-btn flv-btn-outline" style={{ padding: '8px 16px', borderRadius: '20px' }}>
                        ← Todas as lojas
                    </Link>
                </div>

                {/* Header do Detalhe da Loja */}
                <div className="flv-card-detail" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '24px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <span className="flv-badge-code" style={{ fontSize: '14px', padding: '6px 12px' }}>{store.code}</span>
                            <h2 style={{ margin: 0 }}>{store.name}</h2>
                            <span 
                                style={{ 
                                    fontSize: '13px', 
                                    fontWeight: '700',
                                    backgroundColor: orderData.status === 'CONCLUIDO' ? 'rgba(46, 138, 78, 0.08)' : 'rgba(224, 160, 32, 0.08)',
                                    color: orderData.status === 'CONCLUIDO' ? 'var(--flv-success)' : 'var(--flv-warning)',
                                    padding: '4px 10px',
                                    borderRadius: '20px'
                                }}
                            >
                                {getStatusLabel(orderData.status)}
                            </span>
                        </div>
                        <p style={{ color: 'var(--flv-gray-medium)', marginTop: '8px', fontSize: '14px' }}>
                            SR · CD {store.cd} · {store.region} · Gestor: <strong>{store.manager}</strong>
                        </p>
                        <button className="flv-btn flv-btn-outline" style={{ marginTop: '14px', padding: '8px 16px' }} onClick={loadConsumptionHistory}>
                            Ver histórico de consumo
                        </button>
                        <button className="flv-btn flv-btn-outline" style={{ marginTop: '14px', marginLeft: '10px', padding: '8px 16px' }} onClick={loadStoreStock}>
                            Estoque
                        </button>
                        <button
                            className="flv-btn"
                            style={{ marginTop: '14px', marginLeft: '10px', padding: '8px 16px' }}
                            onClick={handleRecalculateSuggestions}
                            disabled={isRecalculatingSuggestions || orderData.status === 'CONCLUIDO'}
                        >
                            {isRecalculatingSuggestions ? 'Recalculando...' : 'Recalcular sugestões'}
                        </button>
                        {recalculateMessage && (
                            <div style={{ marginTop: '10px', color: 'var(--flv-success)', fontSize: '13px', fontWeight: 700 }}>
                                {recalculateMessage}
                            </div>
                        )}
                    </div>

                    {/* Contadores */}
                    <div style={{ display: 'flex', gap: '24px' }}>
                        <div style={{ textAlign: 'center' }}>
                            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--flv-success)', display: 'block' }}>{confirmedItems}</span>
                            <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)', textTransform: 'uppercase' }}>Confirmados</span>
                        </div>
                        <div style={{ textAlign: 'center', borderLeft: '1px solid var(--flv-gray-light)', paddingLeft: '24px' }}>
                            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--flv-gray-medium)', display: 'block' }}>{canceledItems}</span>
                            <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)', textTransform: 'uppercase' }}>Cancelados</span>
                        </div>
                        <div style={{ textAlign: 'center', borderLeft: '1px solid var(--flv-gray-light)', paddingLeft: '24px' }}>
                            <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--flv-warning)', display: 'block' }}>{pendingItems}</span>
                            <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)', textTransform: 'uppercase' }}>Pendentes</span>
                        </div>
                    </div>
                </div>

                {/* Abas de Filtro de Itens */}
                <div className="flv-nav-bar" style={{ marginTop: '32px' }}>
                    <div className="flv-tabs">
                        <button className={`flv-tab ${activeFilter === 'TODOS' ? 'active' : ''}`} onClick={() => setActiveFilter('TODOS')}>
                            Todos ({totalItems})
                        </button>
                        <button className={`flv-tab ${activeFilter === 'CONFIRMADO' ? 'active' : ''}`} onClick={() => setActiveFilter('CONFIRMADO')}>
                            Confirmados ({confirmedItems})
                        </button>
                        <button className={`flv-tab ${activeFilter === 'CANCELADO' ? 'active' : ''}`} onClick={() => setActiveFilter('CANCELADO')}>
                            Cancelados ({canceledItems})
                        </button>
                        <button className={`flv-tab ${activeFilter === 'PENDENTE' ? 'active' : ''}`} onClick={() => setActiveFilter('PENDENTE')}>
                            Pendentes ({pendingItems})
                        </button>
                    </div>
                </div>

                {/* Tabela de Itens */}
                <div className="flv-card-detail">
                    {filteredItems.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--flv-gray-medium)', padding: '24px' }}>Nenhum item correspondente ao filtro.</p>
                    ) : (
                        <table className="flv-table">
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th>Estoque atual</th>
                                    <th style={{ width: '35%' }}>Sugerido vs Pedido</th>
                                    <th>Pedido</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredItems.map(item => {
                                    const maxVal = Math.max(item.suggestedQty, item.orderedQty || 0, 10);
                                    const sugWidth = (item.suggestedQty / maxVal) * 100;
                                    const ordWidth = ((item.orderedQty || 0) / maxVal) * 100;

                                    return (
                                        <tr key={item.id}>
                                            <td style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                                <img 
                                                    className="flv-thumbnail" 
                                                    src={item.product.photoUrl ? item.product.photoUrl : 'https://placehold.co/100x100?text=FLV'} 
                                                    alt={item.product.name} 
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=FLV';
                                                    }}
                                                />
                                                <div>
                                                    <span className="flv-item-desc">{item.product.name}</span>
                                                    <span className="flv-item-sub">
                                                        {item.product.category.name} · {item.product.unit} ({Number(item.product.boxWeight)} kg)
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="flv-stock-value">{item.projection?.currentStock ?? 0}</span>
                                                <span className="flv-item-sub">{item.product.unit}</span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                    {/* Barra de sugerido */}
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '11px', width: '28px', color: 'var(--flv-gray-medium)', fontWeight: '600' }}>SUG</span>
                                                        <div style={{ flex: 1, backgroundColor: 'var(--flv-bg)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
                                                            <div style={{ width: `${sugWidth}%`, height: '100%', backgroundColor: 'var(--flv-primary)', borderRadius: '3px' }} />
                                                        </div>
                                                        <span style={{ fontSize: '11px', width: '24px', fontWeight: '700', color: 'var(--flv-primary)' }}>{item.suggestedQty}</span>
                                                    </div>

                                                    {/* Barra de pedido */}
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontSize: '11px', width: '28px', color: 'var(--flv-gray-medium)', fontWeight: '600' }}>PED</span>
                                                        <div style={{ flex: 1, backgroundColor: 'var(--flv-bg)', height: '6px', borderRadius: '3px', overflow: 'hidden' }}>
                                                            {item.status === 'CONFIRMADO' ? (
                                                                <div style={{ width: `${ordWidth}%`, height: '100%', backgroundColor: 'var(--flv-success)', borderRadius: '3px' }} />
                                                            ) : (
                                                                <div style={{ width: '0%', height: '100%', backgroundColor: 'var(--flv-gray-light)' }} />
                                                            )}
                                                        </div>
                                                        <span style={{ fontSize: '11px', width: '24px', fontWeight: '700', color: item.status === 'CONFIRMADO' ? 'var(--flv-success)' : 'var(--flv-gray-medium)' }}>
                                                            {item.status === 'CONFIRMADO' ? item.orderedQty : '—'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td style={{ fontWeight: '800', fontSize: '16px' }}>
                                                {item.status === 'CONFIRMADO' ? `${item.orderedQty} ${item.product.unit}` : '—'}
                                            </td>
                                            <td>
                                                <span 
                                                    style={{ 
                                                        backgroundColor: item.status === 'CONFIRMADO' ? 'rgba(46, 138, 78, 0.08)' : item.status === 'CANCELADO' ? 'rgba(102, 102, 102, 0.08)' : 'rgba(224, 160, 32, 0.08)',
                                                        color: item.status === 'CONFIRMADO' ? 'var(--flv-success)' : item.status === 'CANCELADO' ? 'var(--flv-gray-medium)' : 'var(--flv-warning)',
                                                        padding: '4px 10px',
                                                        borderRadius: '20px',
                                                        fontSize: '12px',
                                                        fontWeight: '700'
                                                    }}
                                                >
                                                    {item.status === 'CONFIRMADO' ? 'Confirmado' : item.status === 'CANCELADO' ? 'Cancelado' : 'Pendente'}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {isHistoryOpen && (
                <div className="flv-modal">
                    <div className="flv-modal-content flv-history-modal">
                        <div className="flv-history-header">
                            <div>
                                <h2>Histórico de consumo</h2>
                                <p>{store.code} · {store.name}</p>
                            </div>
                            <div className="flv-history-actions">
                                <button className="flv-btn flv-btn-outline" onClick={handleDownloadHistoryTemplate}>
                                    Baixar modelo JSON
                                </button>
                                <button className="flv-btn flv-btn-outline" onClick={handleExportHistory}>
                                    Exportar histórico
                                </button>
                                <label className="flv-btn flv-btn-outline" style={{ cursor: 'pointer' }}>
                                    {isHistoryImporting ? 'Importando...' : 'Importar JSON'}
                                    <input
                                        type="file"
                                        accept=".json"
                                        onChange={handleImportHistory}
                                        style={{ display: 'none' }}
                                        disabled={isHistoryImporting}
                                    />
                                </label>
                                <button className="flv-btn flv-btn-outline" onClick={() => setIsHistoryOpen(false)}>
                                    Fechar
                                </button>
                            </div>
                        </div>

                        {historyImportLog && (
                            <div className="flv-history-import-log">
                                <strong>Importação concluída.</strong> {historyImportLog.count} registros processados e {historyImportLog.deletedCount} removidos.
                                <button
                                    className="flv-btn flv-btn-outline"
                                    style={{ marginLeft: '12px', padding: '6px 12px', fontSize: '12px' }}
                                    onClick={() => downloadHistoryImportReport(historyImportLog.results, store.code)}
                                >
                                    Baixar relatório CSV
                                </button>
                                {historyImportLog.warnings.length > 0 && (
                                    <ul>
                                        {historyImportLog.warnings.map((warning, index) => (
                                            <li key={index}>{warning}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {isHistoryLoading ? (
                            <div className="flv-history-empty">Carregando histórico da loja...</div>
                        ) : historyItems.length === 0 ? (
                            <div className="flv-history-empty">Nenhum histórico de consumo encontrado para esta loja.</div>
                        ) : (
                            <div className="flv-history-table-wrap">
                                <table className="flv-table">
                                    <thead>
                                        <tr>
                                            <th>Produto</th>
                                            <th>Estoque atual</th>
                                            <th>Consumo médio</th>
                                            <th>Últimos registros</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {historyItems.map(item => (
                                            <tr key={item.productId}>
                                                <td>
                                                    <span className="flv-item-desc">{item.productName}</span>
                                                    <span className="flv-item-sub">{item.categoryName} · {item.unit}</span>
                                                </td>
                                                <td style={{ fontWeight: 800 }}>{item.currentStock}</td>
                                                <td style={{ fontWeight: 800 }}>{item.avgConsumption}/dia</td>
                                                <td>
                                                    <div className="flv-history-points">
                                                        {item.points.map(point => (
                                                            <span key={`${item.productId}-${point.date}`} className="flv-history-point">
                                                                <strong>{formatHistoryDate(point.date)}</strong>
                                                                Cons. {point.consumption} · Est. {point.stock}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {isStockOpen && (
                <div className="flv-modal">
                    <div className="flv-modal-content flv-history-modal">
                        <div className="flv-history-header">
                            <div>
                                <h2>Estoque da loja</h2>
                                <p>{store.code} · {store.name}</p>
                            </div>
                            <div className="flv-history-actions">
                                <button className="flv-btn flv-btn-outline" onClick={handleDownloadStockTemplate}>
                                    Baixar modelo JSON
                                </button>
                                <button className="flv-btn flv-btn-outline" onClick={handleExportStock}>
                                    Exportar estoque
                                </button>
                                <label className="flv-btn flv-btn-outline" style={{ cursor: 'pointer' }}>
                                    {isStockImporting ? 'Importando...' : 'Importar JSON'}
                                    <input
                                        type="file"
                                        accept=".json"
                                        onChange={handleImportStock}
                                        style={{ display: 'none' }}
                                        disabled={isStockImporting}
                                    />
                                </label>
                                <button
                                    className="flv-btn"
                                    onClick={handleSaveStock}
                                    disabled={isStockSaving || isStockLoading || stockDirtyProductIds.size === 0}
                                >
                                    {isStockSaving ? 'Salvando...' : 'Salvar alterações'}
                                </button>
                                <button className="flv-btn flv-btn-outline" onClick={() => setIsStockOpen(false)}>
                                    Fechar
                                </button>
                            </div>
                        </div>

                        {stockMessage && (
                            <div className="flv-history-import-log">
                                <strong>{stockMessage}</strong>
                            </div>
                        )}

                        {stockImportLog && (
                            <div className="flv-history-import-log">
                                <strong>Processamento concluído.</strong> {stockImportLog.count} estoques processados.
                                <button
                                    className="flv-btn flv-btn-outline"
                                    style={{ marginLeft: '12px', padding: '6px 12px', fontSize: '12px' }}
                                    onClick={() => downloadStockImportReport(stockImportLog.results, store.code)}
                                >
                                    Baixar relatório CSV
                                </button>
                                {stockImportLog.warnings.length > 0 && (
                                    <ul>
                                        {stockImportLog.warnings.map((warning, index) => (
                                            <li key={index}>{warning}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {isStockLoading ? (
                            <div className="flv-history-empty">Carregando estoque da loja...</div>
                        ) : stockItems.length === 0 ? (
                            <div className="flv-history-empty">Nenhum produto encontrado para edição de estoque.</div>
                        ) : (
                            <div className="flv-history-table-wrap">
                                <table className="flv-table">
                                    <thead>
                                        <tr>
                                            <th>Produto</th>
                                            <th>Estoque atual</th>
                                            <th>Consumo usado</th>
                                            <th>Última atualização</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {stockItems.map(item => (
                                            <tr key={item.productId}>
                                                <td>
                                                    <span className="flv-item-desc">{item.productName}</span>
                                                    <span className="flv-item-sub">{item.categoryName} · {item.unit}</span>
                                                </td>
                                                <td>
                                                    <input
                                                        className="flv-stock-input"
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        value={item.currentStock}
                                                        onChange={(event) => handleStockChange(item.productId, event.target.value)}
                                                    />
                                                </td>
                                                <td style={{ fontWeight: 800 }}>{item.historicConsumption}/dia</td>
                                                <td>{item.latestDate ? formatHistoryDate(item.latestDate) : 'Sem registro'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvStoreDetailPage;
