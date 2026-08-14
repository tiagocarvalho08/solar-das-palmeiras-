import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';
import FlvConsumptionChart from '../ui/FlvConsumptionChart';
import FlvOrderSummary from '../ui/FlvOrderSummary';

interface Category {
    id: string;
    name: string;
    color: string;
}

interface Product {
    id: string;
    name: string;
    unit: string;
    boxWeight: number;
    photoUrl: string | null;
    minMultiple: number;
    category: Category;
}

interface StoreOrderItem {
    id: string;
    productId: string;
    product: Product;
    suggestedQty: number;
    orderedQty: number | null;
    status: 'PENDENTE' | 'CONFIRMADO' | 'CANCELADO';
    cancelReason?: string | null;
    projection?: {
        points: any[];
        alert: string | null;
        avgConsumption: number;
        currentStock: number;
    };
    inputQty?: number;
}

interface Store {
    id: string;
    code: string;
    name: string;
    region: string;
    cd: string;
    manager: string;
}

export const FlvGestorOrderPage: React.FC = () => {
    const [stores, setStores] = useState<Store[]>([]);
    const [selectedStoreId, setSelectedStoreId] = useState<string>('');
    const [cycle, setCycle] = useState<any | null>(null);
    const [order, setOrder] = useState<any | null>(null);
    const [items, setItems] = useState<StoreOrderItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'TODOS' | 'PENDENTE' | 'CONFIRMADO' | 'CANCELADO'>('TODOS');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Estados locais para fluxo de Edição e Cancelamento (com motivos) do protótipo
    const [editingItems, setEditingItems] = useState<Record<string, boolean>>({});
    const [cancelingItemId, setCancelingItemId] = useState<string | null>(null);
    const [cancelReason, setCancelReason] = useState<string>('');

    const loadInitialData = async () => {
        try {
            // 1. Carregar lojas para o seletor de testes
            const storesRes = await apiClient.get('/flv/stores');
            const storesList = storesRes.data || [];
            setStores(storesList);
            
            // 2. Carregar ciclo ativo
            const cycleRes = await apiClient.get('/flv/cycles/active');
            setCycle(cycleRes.data || null);

            if (storesList.length > 0) {
                setSelectedStoreId(storesList[0].id);
            } else {
                setIsLoading(false);
            }
        } catch (err) {
            console.error('Erro ao carregar dados iniciais:', err);
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadOrderData = async () => {
        if (!selectedStoreId || !cycle) return;
        setIsLoading(true);
        try {
            const res = await apiClient.get(`/flv/store-orders?cycleId=${cycle.id}&storeId=${selectedStoreId}`);
            setOrder(res.data);
            
            const rawItems = res.data.items || [];
            
            // Consumir as projeções calculadas em lote diretamente do backend, reduzindo 265 requests para apenas 1
            const loadedItems = rawItems.map((item: any) => {
                return {
                    ...item,
                    projection: item.projection || { points: [], alert: null, avgConsumption: 15, currentStock: 30 },
                    inputQty: item.orderedQty !== null ? item.orderedQty : item.suggestedQty
                };
            });

            // Ordenação estável por Categoria e Nome do Produto
            loadedItems.sort((a: any, b: any) => {
                const catA = a.product?.category?.name || '';
                const catB = b.product?.category?.name || '';
                if (catA !== catB) return catA.localeCompare(catB);
                const nameA = a.product?.name || '';
                const nameB = b.product?.name || '';
                return nameA.localeCompare(nameB);
            });

            setItems(loadedItems);
            setEditingItems({});
            setCancelingItemId(null);
            setCancelReason('');
        } catch (err) {
            console.error('Erro ao carregar pedido:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadOrderData();
    }, [selectedStoreId, cycle]);

    const handleQtyChange = (itemId: string, val: number) => {
        setItems(prev => prev.map(item => {
            if (item.id === itemId) {
                const minMultiple = item.product.minMultiple || 1;
                // Garantir múltiplos corretos e mínimo de 0
                const multipleVal = Math.max(0, Math.round(val / minMultiple) * minMultiple);
                return { ...item, inputQty: multipleVal };
            }
            return item;
        }));
    };

    const handleConfirmItem = async (item: StoreOrderItem) => {
        const qty = item.inputQty !== undefined ? item.inputQty : item.suggestedQty;
        
        // Validar múltiplos antes de enviar
        if (item.product.minMultiple && qty % item.product.minMultiple !== 0) {
            alert(`A quantidade digitada (${qty}) deve ser múltiplo de ${item.product.minMultiple}.`);
            return;
        }

        try {
            await apiClient.put(`/flv/store-orders/items/${item.id}`, {
                productId: item.productId,
                orderedQty: qty,
                status: 'CONFIRMADO'
            });
            setEditingItems(prev => ({ ...prev, [item.id]: false }));
            loadOrderData();
        } catch (err) {
            console.error('Erro ao confirmar item:', err);
        }
    };

    const submitCancelItem = async (item: StoreOrderItem) => {
        try {
            await apiClient.put(`/flv/store-orders/items/${item.id}`, {
                productId: item.productId,
                status: 'CANCELADO',
                cancelReason: cancelReason.trim() || undefined
            });
            setCancelingItemId(null);
            setCancelReason('');
            setEditingItems(prev => ({ ...prev, [item.id]: false }));
            loadOrderData();
        } catch (err) {
            console.error('Erro ao cancelar item:', err);
        }
    };

    const handleReopenItem = async (item: StoreOrderItem) => {
        try {
            await apiClient.put(`/flv/store-orders/items/${item.id}`, {
                productId: item.productId,
                status: 'PENDENTE'
            });
            setEditingItems(prev => ({ ...prev, [item.id]: false }));
            loadOrderData();
        } catch (err) {
            console.error('Erro ao reabrir item:', err);
        }
    };

    const handleFinalizeOrder = async () => {
        if (!order) return;
        setIsSubmitting(true);
        try {
            await apiClient.post(`/flv/store-orders/${order.id}/finalize`);
            alert('Pedido enviado com sucesso para a coordenação!');
            loadOrderData();
        } catch (err) {
            console.error('Erro ao finalizar pedido:', err);
            alert('Não foi possível finalizar. Responda todos os itens pendentes.');
        } finally {
            setIsSubmitting(false);
        }
    };

    // Contadores
    const answeredCount = items.filter(item => item.status !== 'PENDENTE').length;
    const pendingCount = items.filter(item => item.status === 'PENDENTE').length;
    const confirmedCount = items.filter(item => item.status === 'CONFIRMADO').length;
    const canceledCount = items.filter(item => item.status === 'CANCELADO').length;

    // Filtro da tab ativa
    const filteredItems = items.filter(item => {
        if (activeTab === 'TODOS') return true;
        return item.status === activeTab;
    });

    if (isLoading && stores.length === 0) {
        return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--flv-bg)' }}>Carregando visão do gestor...</div>;
    }

    if (stores.length === 0) {
        return (
            <div className="flv-container">
                <FlvHeader title="Pedido do Gestor" hideUser={true} />
                <div className="flv-content" style={{ textAlign: 'center' }}>
                    <h3>Nenhuma loja cadastrada no sistema.</h3>
                    <p style={{ color: 'var(--flv-gray-medium)' }}>Cadastre lojas na visão da coordenação para utilizar a visão do gestor.</p>
                    <Link to="/flv/dashboard" className="flv-btn" style={{ marginTop: '20px' }}>Ir para Coordenação</Link>
                </div>
            </div>
        );
    }

    if (!cycle) {
        return (
            <div className="flv-container">
                <FlvHeader title="Pedido do Gestor" hideUser={true} />
                <div className="flv-content" style={{ textAlign: 'center' }}>
                    <h3>Nenhum ciclo de compras em andamento.</h3>
                    <p style={{ color: 'var(--flv-gray-medium)' }}>A coordenação deve abrir um ciclo de compra diário.</p>
                    <Link to="/flv/dashboard" className="flv-btn" style={{ marginTop: '20px' }}>Ir para Coordenação</Link>
                </div>
            </div>
        );
    }

    const currentStore = stores.find(s => s.id === selectedStoreId);

    return (
        <div className="flv-container">
            <FlvHeader 
                title="Pedido do dia" 
                subtitle="Frutas, Legumes e Verduras"
                cycleInfo={new Date(cycle.orderDate).toLocaleDateString('pt-BR')}
                deliveryInfo={new Date(cycle.deliveryDate).toLocaleDateString('pt-BR')}
                actionLink={{ label: '← Visão da coordenação', to: '/flv/dashboard' }}
            />

            <div className="flv-content">
                {/* Seletor de Loja para Teste */}
                <div className="flv-card-detail" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--flv-gray-medium)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>Simulação de Loja / Gestor</span>
                        <select 
                            className="flv-form-control" 
                            style={{ width: '280px', fontWeight: '700' }} 
                            value={selectedStoreId} 
                            onChange={e => setSelectedStoreId(e.target.value)}
                        >
                            {stores.map(s => (
                                <option key={s.id} value={s.id}>{s.code} - {s.name}</option>
                            ))}
                        </select>
                    </div>
                    {currentStore && (
                        <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>Gestor ativo:</span>
                            <span style={{ fontSize: '15px', fontWeight: '700', display: 'block' }}>{currentStore.manager}</span>
                        </div>
                    )}
                </div>

                <div style={{ fontSize: '18px', fontWeight: '800', marginBottom: '24px', display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span>{answeredCount} de {items.length} itens respondidos</span>
                    <span style={{ color: 'var(--flv-gray-medium)', fontSize: '14px', fontWeight: '500' }}>({pendingCount} pendentes)</span>
                </div>

                <div className="flv-gestor-grid">
                    {/* Painel Principal */}
                    <div className="flv-gestor-main">
                        {/* Tabs de Filtro */}
                        <div className="flv-nav-bar" style={{ marginBottom: '20px' }}>
                            <div className="flv-tabs">
                                <button className={`flv-tab ${activeTab === 'TODOS' ? 'active' : ''}`} onClick={() => setActiveTab('TODOS')}>
                                    Todos ({items.length})
                                </button>
                                <button className={`flv-tab ${activeTab === 'PENDENTE' ? 'active' : ''}`} onClick={() => setActiveTab('PENDENTE')}>
                                    Pendentes ({pendingCount})
                                </button>
                                <button className={`flv-tab ${activeTab === 'CONFIRMADO' ? 'active' : ''}`} onClick={() => setActiveTab('CONFIRMADO')}>
                                    Confirmados ({confirmedCount})
                                </button>
                                <button className={`flv-tab ${activeTab === 'CANCELADO' ? 'active' : ''}`} onClick={() => setActiveTab('CANCELADO')}>
                                    Cancelados ({canceledCount})
                                </button>
                            </div>
                        </div>

                        {/* Listagem de Itens de Produto */}
                        {filteredItems.length === 0 ? (
                            <div className="flv-card-detail" style={{ textAlign: 'center', padding: '40px', color: 'var(--flv-gray-medium)' }}>
                                Nenhum item pendente ou respondido nesta lista.
                            </div>
                        ) : (
                            filteredItems.map(item => (
                                <div className="flv-product-card-large" key={item.id} style={{ borderLeft: item.status === 'CONFIRMADO' ? '6px solid var(--flv-success)' : item.status === 'CANCELADO' ? '6px solid var(--flv-gray-medium)' : '6px solid var(--flv-warning)' }}>
                                    
                                    {/* Imagem do Produto */}
                                    <img 
                                        className="flv-product-img-large" 
                                        src={item.product.photoUrl ? item.product.photoUrl : 'https://placehold.co/150x150?text=FLV'} 
                                        alt={item.product.name} 
                                        onError={(e) => {
                                            (e.target as HTMLImageElement).src = 'https://placehold.co/150x150?text=FLV';
                                        }}
                                    />

                                    {/* Informações e Gráfico */}
                                    <div className="flv-product-info">
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <span 
                                                    style={{ 
                                                        color: item.product.category.color,
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        letterSpacing: '0.5px',
                                                        textTransform: 'uppercase'
                                                    }}
                                                >
                                                    ● {item.product.category.name}
                                                </span>
                                                <h3 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: '800' }}>{item.product.name}</h3>
                                                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>
                                                    {item.product.unit} (Caixa de {Number(item.product.boxWeight)} kg)
                                                </span>
                                            </div>
                                            
                                            <span 
                                                style={{ 
                                                    fontSize: '12px',
                                                    fontWeight: '700',
                                                    color: item.status === 'CONFIRMADO' ? 'var(--flv-success)' : item.status === 'CANCELADO' ? 'var(--flv-gray-medium)' : 'var(--flv-warning)'
                                                }}
                                            >
                                                ● {item.status === 'CONFIRMADO' ? 'Confirmado' : item.status === 'CANCELADO' ? 'Cancelado' : 'Pendente'}
                                            </span>
                                        </div>

                                        <div style={{ display: 'flex', gap: '24px', marginTop: '16px', alignItems: 'center' }}>
                                            <div>
                                                <span style={{ fontSize: '11px', color: 'var(--flv-gray-medium)', display: 'block', textTransform: 'uppercase' }}>Estoque Atual</span>
                                                <strong style={{ fontSize: '16px' }}>{item.projection?.currentStock || 0} cx</strong>
                                            </div>
                                            
                                            {/* Gráfico SVG de Projeção */}
                                            <div style={{ flex: 1, maxWidth: '340px', height: '90px', margin: '0 8px' }}>
                                                {item.projection && (
                                                    <FlvConsumptionChart points={item.projection.points} />
                                                )}
                                            </div>
                                        </div>

                                        {/* Alerta de Estoque */}
                                        {item.projection?.alert && (
                                            <div className="flv-alert-danger">
                                                ⚠ {item.projection.alert}
                                            </div>
                                        )}
                                    </div>

                                    {/* Ações e inputs do item com lógica de estados do protótipo */}
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '16px', minWidth: '200px', borderLeft: '1px solid var(--flv-gray-light)', paddingLeft: '24px', justifyContent: 'center' }}>
                                        {cancelingItemId === item.id ? (
                                            /* 1. Fluxo de Cancelamento (Motivo) - Imagem 3 */
                                            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--flv-gray-medium)', textTransform: 'uppercase', display: 'block' }}>Motivo do cancelamento</span>
                                                <textarea 
                                                    className="flv-form-control" 
                                                    style={{ width: '100%', minHeight: '50px', fontSize: '12px', padding: '8px', resize: 'none', borderRadius: '6px' }}
                                                    placeholder="Ex.: já temos estoque..."
                                                    value={cancelReason}
                                                    onChange={e => setCancelReason(e.target.value)}
                                                />
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                    {['Estoque suficiente', 'Baixa demanda', 'Qualidade lote anterior', 'Promoção encerrada'].map(r => (
                                                        <button 
                                                            key={r}
                                                            type="button"
                                                            style={{ padding: '3px 6px', fontSize: '9px', border: '1px solid var(--flv-gray-light)', borderRadius: '12px', backgroundColor: 'var(--flv-bg)', cursor: 'pointer', color: 'var(--flv-gray-dark)', fontWeight: '600' }}
                                                            onClick={() => setCancelReason(r)}
                                                        >
                                                            {r}
                                                        </button>
                                                    ))}
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px', width: '100%', marginTop: '6px' }}>
                                                    <button 
                                                        className="flv-btn flv-btn-outline" 
                                                        style={{ flex: 1, padding: '6px 12px', fontSize: '12px', fontWeight: '700', justifyContent: 'center', borderColor: 'var(--flv-gray-medium)', color: 'var(--flv-gray-medium)' }}
                                                        onClick={() => {
                                                            setCancelingItemId(null);
                                                            setCancelReason('');
                                                        }}
                                                    >
                                                        Voltar
                                                    </button>
                                                    <button 
                                                        className="flv-btn" 
                                                        style={{ flex: 1, padding: '6px 12px', fontSize: '12px', fontWeight: '700', justifyContent: 'center', backgroundColor: 'var(--flv-gray-dark)', color: '#fff' }}
                                                        onClick={() => submitCancelItem(item)}
                                                    >
                                                        Confirmar
                                                    </button>
                                                </div>
                                            </div>
                                        ) : item.status === 'CONFIRMADO' && !editingItems[item.id] ? (
                                            /* 2. Visualização Confirmado - Imagem 2 */
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', width: '100%' }}>
                                                <div style={{ textAlign: 'right' }}>
                                                    <strong style={{ fontSize: '24px', fontWeight: '800', color: 'var(--flv-success)', display: 'block' }}>
                                                        {item.orderedQty} cx
                                                    </strong>
                                                    <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)' }}>
                                                        ({(Number(item.product.boxWeight) * (item.orderedQty || 0)).toFixed(0)} kg)
                                                    </span>
                                                </div>
                                                <button 
                                                    style={{ background: 'none', border: 'none', color: 'var(--flv-primary)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 0', fontWeight: '700', outline: 'none', marginTop: '8px' }}
                                                    onClick={() => setEditingItems(prev => ({ ...prev, [item.id]: true }))}
                                                >
                                                    ✏️ Editar quantidade
                                                </button>
                                            </div>
                                        ) : item.status === 'CANCELADO' && !editingItems[item.id] ? (
                                            /* 3. Visualização Cancelado - Imagem 4 */
                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', width: '100%' }}>
                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ fontSize: '11px', color: 'var(--flv-danger)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>Cancelado</span>
                                                    {item.cancelReason && (
                                                        <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)', fontStyle: 'italic', display: 'block', maxWidth: '180px', wordBreak: 'break-word' }}>
                                                            "{item.cancelReason}"
                                                        </span>
                                                    )}
                                                </div>
                                                <button 
                                                    style={{ background: 'none', border: 'none', color: 'var(--flv-primary)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 0', fontWeight: '700', outline: 'none', marginTop: '8px' }}
                                                    onClick={() => handleReopenItem(item)}
                                                >
                                                    🔄 Reabrir item
                                                </button>
                                            </div>
                                        ) : (
                                            /* 4. Edição padrão / Pendente - Imagem 1 */
                                            <>
                                                <div style={{ textAlign: 'right' }}>
                                                    <span style={{ fontSize: '11px', color: 'var(--flv-gray-medium)', display: 'block', textTransform: 'uppercase' }}>Sugerido pelo Sistema</span>
                                                    <strong style={{ fontSize: '16px', color: 'var(--flv-primary)' }}>{item.suggestedQty} cx</strong>
                                                </div>

                                                {/* Seletor de Quantidade */}
                                                <div className="flv-qty-selector">
                                                    <button 
                                                        className="flv-qty-btn"
                                                        onClick={() => handleQtyChange(item.id, (item.inputQty || 0) - (item.product.minMultiple || 1))}
                                                    >
                                                        −
                                                    </button>
                                                    <input 
                                                        className="flv-qty-input" 
                                                        type="number"
                                                        value={item.inputQty !== undefined ? item.inputQty : ''}
                                                        onChange={e => handleQtyChange(item.id, Number(e.target.value))}
                                                    />
                                                    <button 
                                                        className="flv-qty-btn"
                                                        onClick={() => handleQtyChange(item.id, (item.inputQty || 0) + (item.product.minMultiple || 1))}
                                                    >
                                                        +
                                                    </button>
                                                </div>

                                                {item.product.minMultiple && (
                                                    <span style={{ fontSize: '11px', color: 'var(--flv-gray-medium)' }}>
                                                        Múltiplos de {item.product.minMultiple} cx
                                                    </span>
                                                )}

                                                <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
                                                    <button 
                                                        className="flv-btn flv-btn-outline" 
                                                        style={{ flex: 1, padding: '6px 12px', fontSize: '12px', fontWeight: '700', justifyContent: 'center', borderColor: 'var(--flv-gray-medium)', color: 'var(--flv-gray-medium)' }}
                                                        onClick={() => {
                                                            if (item.status === 'PENDENTE') {
                                                                setCancelingItemId(item.id);
                                                                setCancelReason('');
                                                            } else {
                                                                setEditingItems(prev => ({ ...prev, [item.id]: false }));
                                                            }
                                                        }}
                                                    >
                                                        Cancelar
                                                    </button>
                                                    <button 
                                                        className="flv-btn flv-btn-success" 
                                                        style={{ flex: 1, padding: '6px 12px', fontSize: '12px', fontWeight: '700', justifyContent: 'center' }}
                                                        onClick={() => handleConfirmItem(item)}
                                                    >
                                                        Confirmar
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Barra Lateral do Resumo do Pedido */}
                    {order && (
                        <FlvOrderSummary 
                            deliveryDate={cycle.deliveryDate}
                            confirmedCount={confirmedCount}
                            pendingCount={pendingCount}
                            canceledCount={canceledCount}
                            onFinalize={handleFinalizeOrder}
                            isLoading={isSubmitting}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};

export default FlvGestorOrderPage;
