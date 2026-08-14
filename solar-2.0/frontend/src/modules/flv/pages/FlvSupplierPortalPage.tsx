import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface PurchaseOrderItem {
    id: string;
    product: {
        name: string;
        photoUrl: string | null;
        category: {
            name: string;
        };
    };
    quantity: number;
    unit: string;
}

interface PurchaseOrder {
    id: string;
    code: string;
    status: 'PENDENTE' | 'CONFIRMADO' | 'SOLICITADO_AJUSTE';
    totalVolume: number;
    generatedAt: string;
    supplier: {
        name: string;
    };
    cycle: {
        orderDate: string;
        deliveryDate: string;
    };
    items: PurchaseOrderItem[];
}

export const FlvSupplierPortalPage: React.FC = () => {
    const { token } = useParams<{ token: string }>();
    const [po, setPo] = useState<PurchaseOrder | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);

    const loadOrder = async () => {
        setIsLoading(true);
        try {
            const res = await apiClient.get(`/flv/purchase-orders/public/${token}`);
            setPo(res.data);
        } catch (err) {
            console.error('Erro ao buscar pedido do fornecedor:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadOrder();
    }, [token]);

    const handleUpdateStatus = async (status: 'CONFIRMADO' | 'SOLICITADO_AJUSTE') => {
        if (!po) return;
        setIsUpdating(true);
        try {
            await apiClient.put(`/flv/purchase-orders/public/${po.id}/status`, { status });
            alert(status === 'CONFIRMADO' ? 'Pedido confirmado com sucesso!' : 'A solicitação de ajuste foi enviada à coordenação.');
            loadOrder();
        } catch (err) {
            console.error('Erro ao atualizar status do pedido:', err);
            alert('Não foi possível processar a ação.');
        } finally {
            setIsUpdating(false);
        }
    };

    if (isLoading) {
        return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--flv-bg)' }}>Carregando portal do fornecedor...</div>;
    }

    if (!po) {
        return (
            <div className="flv-container">
                <FlvHeader title="Portal do Fornecedor" hideUser={true} />
                <div className="flv-content" style={{ textAlign: 'center', padding: '80px 20px' }}>
                    <h3>Pedido não encontrado ou link inválido.</h3>
                    <p style={{ color: 'var(--flv-gray-medium)' }}>Verifique o link enviado pela coordenação do FLV.</p>
                </div>
            </div>
        );
    }

    const formatLocalDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
            return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="flv-container">
            {/* Header público do portal */}
            <FlvHeader 
                title="Portal do fornecedor" 
                subtitle="Abastecimento central FLV"
                actionLink={{ label: '← Visão da coordenação', to: '/flv/dashboard' }}
                hideUser={true}
            />

            <div className="flv-content" style={{ maxWidth: '1000px' }}>
                {/* Status Alert */}
                {po.status === 'CONFIRMADO' && (
                    <div style={{ backgroundColor: 'rgba(46, 138, 78, 0.08)', border: '1px solid var(--flv-success)', color: 'var(--flv-success)', padding: '16px', borderRadius: '8px', marginBottom: '24px', fontWeight: '700', fontSize: '15px' }}>
                        ✓ Você confirmou este pedido. A coordenação foi notificada.
                    </div>
                )}
                {po.status === 'SOLICITADO_AJUSTE' && (
                    <div style={{ backgroundColor: 'rgba(224, 160, 32, 0.08)', border: '1px solid var(--flv-warning)', color: 'var(--flv-warning)', padding: '16px', borderRadius: '8px', marginBottom: '24px', fontWeight: '700', fontSize: '15px' }}>
                        ⚠ Ajuste solicitado. A coordenação de compras revisará as quantidades.
                    </div>
                )}

                {/* Painel do Pedido */}
                <div className="flv-card-detail" style={{ borderTop: '6px solid var(--flv-primary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px', borderBottom: '1px solid var(--flv-gray-light)', paddingBottom: '20px', marginBottom: '20px' }}>
                        <div>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--flv-gray-medium)', textTransform: 'uppercase' }}>Pedido Recebido</span>
                            <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '4px 0' }}>{po.supplier.name}</h2>
                            <span style={{ fontSize: '14px', color: 'var(--flv-gray-medium)', fontWeight: '600' }}>Código do Pedido: {po.code}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '24px', textAlign: 'right' }}>
                            <div>
                                <span style={{ fontSize: '11px', color: 'var(--flv-gray-medium)', display: 'block', textTransform: 'uppercase' }}>Data do Ciclo</span>
                                <strong style={{ fontSize: '15px' }}>{formatLocalDate(po.cycle.orderDate)}</strong>
                            </div>
                            <div style={{ borderLeft: '1px solid var(--flv-gray-light)', paddingLeft: '24px' }}>
                                <span style={{ fontSize: '11px', color: 'var(--flv-gray-medium)', display: 'block', textTransform: 'uppercase' }}>Previsão de Entrega</span>
                                <strong style={{ fontSize: '15px', color: 'var(--flv-success)' }}>{formatLocalDate(po.cycle.deliveryDate)}</strong>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', fontSize: '14px' }}>
                        <span>Total de Itens: <strong>{po.items.length}</strong></span>
                        <span>Volume Total: <strong>{po.totalVolume} un</strong></span>
                    </div>

                    {/* Tabela de Itens */}
                    <table className="flv-table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th>Unidade</th>
                                <th>Quantidade</th>
                            </tr>
                        </thead>
                        <tbody>
                             {po.items.map(item => (
                                <tr key={item.id}>
                                    <td style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                        <img 
                                            className="flv-thumbnail" 
                                            src={item.product?.photoUrl ? item.product.photoUrl : 'https://placehold.co/100x100?text=FLV'} 
                                            alt={item.product?.name || 'Produto Removido'} 
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=FLV';
                                            }}
                                        />
                                        <div>
                                            <span className="flv-item-desc">{item.product?.name || 'Produto Removido'}</span>
                                            <span className="flv-item-sub">{item.product?.category?.name || 'Sem Categoria'}</span>
                                        </div>
                                    </td>
                                    <td>{item.unit}</td>
                                    <td style={{ fontWeight: '800', fontSize: '16px' }}>{item.quantity}</td>
                                </tr>
                            ))}

                        </tbody>
                    </table>

                    {/* Ações do Fornecedor */}
                    {po.status === 'PENDENTE' && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', marginTop: '32px' }}>
                            <button 
                                className="flv-btn flv-btn-outline" 
                                onClick={() => handleUpdateStatus('SOLICITADO_AJUSTE')}
                                disabled={isUpdating}
                                style={{ borderColor: 'var(--flv-warning)', color: 'var(--flv-warning)' }}
                            >
                                Solicitar ajuste
                            </button>
                            <button 
                                className="flv-btn flv-btn-success" 
                                onClick={() => handleUpdateStatus('CONFIRMADO')}
                                disabled={isUpdating}
                            >
                                ✓ Confirmar pedido
                            </button>
                        </div>
                    )}
                </div>

                <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--flv-gray-medium)', marginTop: '24px' }}>
                    Documento gerado automaticamente pela coordenação de abastecimento FLV · Pedido nº {po.code}
                </div>
            </div>
        </div>
    );
};

export default FlvSupplierPortalPage;
