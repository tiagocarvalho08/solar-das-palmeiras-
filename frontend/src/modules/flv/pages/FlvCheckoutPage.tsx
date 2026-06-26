import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface DemandItem {
    storeId: string;
    storeCode: string;
    storeName: string;
    orderedQty: number;
    unit: string;
}
interface ConsolidatedItem {
    productId: string;
    productName: string;
    categoryName: string;
    unit: string;
    boxWeight: number;
    photoUrl: string | null;
    totalDemand: number;
    originalDemand?: number;
    wasAdjusted?: boolean;
    defaultSupplierId: string | null;
    defaultSupplierName: string | null;
    demands: DemandItem[];
}

interface SupplierSummary {
    supplierId: string;
    supplierName: string;
    email: string | null;
    phone: string | null;
    cnpj: string | null;
    itemsCount: number;
    totalVolume: number;
    items: {
        productId: string;
        productName: string;
        unit: string;
        quantity: number;
    }[];
    isGenerated: boolean;
    po: {
        id: string;
        code: string;
        token: string;
        status: string;
        generatedAt: string;
    } | null;
}

interface Cycle {
    id: string;
    orderDate: string;
    deliveryDate: string;
    status: string;
}

export const FlvCheckoutPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const cycleIdParam = searchParams.get('cycleId');

    const [cycle, setCycle] = useState<Cycle | null>(null);
    const [step, setStep] = useState<'CONSOLIDACAO' | 'FORNECEDOR'>('CONSOLIDACAO');
    const [consolidatedItems, setConsolidatedItems] = useState<ConsolidatedItem[]>([]);
    const [suppliersSummary, setSuppliersSummary] = useState<SupplierSummary[]>([]);
    const [allSuppliers, setAllSuppliers] = useState<{ id: string; name: string }[]>([]);
    const [expandedItem, setExpandedItem] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);

    const isReadOnly = cycle ? cycle.status === 'CONCLUIDO' : false;

    const loadCheckoutData = async () => {
        setIsLoading(true);
        try {
            // Obter ciclo por ID ou ciclo ativo
            let cycleRes;
            if (cycleIdParam) {
                cycleRes = await apiClient.get(`/flv/cycles/${cycleIdParam}`);
            } else {
                cycleRes = await apiClient.get('/flv/cycles/active');
            }

            if (cycleRes.data) {
                setCycle(cycleRes.data);
                const cycleId = cycleRes.data.id;

                // Carregar fornecedores para dropdown
                const suppliersRes = await apiClient.get('/flv/suppliers');
                setAllSuppliers(suppliersRes.data || []);

                // Carregar consolidação (Tela 3)
                const consRes = await apiClient.get(`/flv/purchase-orders/consolidation?cycleId=${cycleId}`);
                setConsolidatedItems(consRes.data || []);

                // Carregar resumo por fornecedor (Tela 4)
                const sumRes = await apiClient.get(`/flv/purchase-orders/suppliers-summary?cycleId=${cycleId}`);
                setSuppliersSummary(sumRes.data || []);
            } else {
                setCycle(null);
            }
        } catch (err) {
            console.error('Erro ao carregar dados de checkout:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCheckoutData();
    }, [cycleIdParam]);

    const handleSupplierChange = async (productId: string, supplierId: string) => {
        if (!cycle) return;
        try {
            await apiClient.put('/flv/purchase-orders/consolidation/supplier', {
                cycleId: cycle.id,
                productId,
                supplierId
            });
            // Recarregar os agrupamentos e dados
            const consRes = await apiClient.get(`/flv/purchase-orders/consolidation?cycleId=${cycle.id}`);
            setConsolidatedItems(consRes.data || []);
            
            const sumRes = await apiClient.get(`/flv/purchase-orders/suppliers-summary?cycleId=${cycle.id}`);
            setSuppliersSummary(sumRes.data || []);
        } catch (err) {
            console.error('Erro ao atualizar fornecedor do produto:', err);
            alert('Não foi possível alterar o fornecedor.');
        }
    };

    const handleGeneratePO = async (supplierId: string) => {
        if (!cycle) return;
        try {
            await apiClient.post('/flv/purchase-orders/generate', {
                cycleId: cycle.id,
                supplierId
            });
            // Recarregar resumos de fornecedores
            const sumRes = await apiClient.get(`/flv/purchase-orders/suppliers-summary?cycleId=${cycle.id}`);
            setSuppliersSummary(sumRes.data || []);
        } catch (err) {
            console.error('Erro ao gerar pedido de compra:', err);
            alert('Erro ao gerar o pedido de compra.');
        }
    };

    const handleCopyLink = (token: string) => {
        const url = `${window.location.origin}/flv/fornecedor/${token}`;
        navigator.clipboard.writeText(url);
        alert('Link copiado com sucesso!');
    };

    const handleExportExcel = async () => {
        if (!cycle) return;
        setIsExporting(true);
        try {
            const res = await apiClient.get(`/flv/purchase-orders/consolidation/export?cycleId=${cycle.id}`, {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `consolidacao_ciclo_${new Date(cycle.orderDate).toISOString().split('T')[0]}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erro ao exportar excel:', err);
            alert('Não foi possível exportar a consolidação.');
        } finally {
            setIsExporting(false);
        }
    };

    const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!cycle) return;
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        setIsImporting(true);
        try {
            await apiClient.post(`/flv/purchase-orders/consolidation/import?cycleId=${cycle.id}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            alert('Planilha importada com sucesso!');
            await loadCheckoutData();
        } catch (err) {
            console.error('Erro ao importar excel:', err);
            alert('Não foi possível importar a planilha. Verifique o formato do arquivo.');
        } finally {
            setIsImporting(false);
            e.target.value = '';
        }
    };

    const handleConcludeCycle = async () => {
        if (!cycle) return;
        if (!window.confirm('Tem certeza de que deseja concluir este ciclo? Isso encerrará a captação de pedidos de todas as lojas.')) {
            return;
        }

        try {
            await apiClient.post(`/flv/cycles/${cycle.id}/conclude`);
            alert('Ciclo concluído com sucesso!');
            navigate('/flv/ciclos');
        } catch (err) {
            console.error('Erro ao concluir ciclo:', err);
            alert('Não foi possível concluir o ciclo.');
        }
    };

    const handleSendWhatsApp = (sup: SupplierSummary) => {
        if (!cycle || !sup.po) return;
        
        const formattedCycle = new Date(cycle.orderDate).toLocaleDateString('pt-BR');
        const formattedDelivery = new Date(cycle.deliveryDate).toLocaleDateString('pt-BR');

        let msg = `🛒 *Pedido FLV - ${sup.po.code}*\n`;
        msg += `Fornecedor: *${sup.supplierName}*\n`;
        msg += `Ciclo: ${formattedCycle} | Entrega: ${formattedDelivery}\n\n`;
        msg += `*Itens:*\n`;
        sup.items.forEach(item => {
            msg += `• ${item.productName} - ${item.quantity} ${item.unit}\n`;
        });
        msg += `\nVolume total: *${sup.totalVolume} un*\n\n`;
        msg += `📋 *Veja o pedido completo:*\n`;
        msg += `${window.location.origin}/flv/fornecedor/${sup.po.token}\n`;

        const encodedText = encodeURIComponent(msg);
        const cleanedPhone = sup.phone ? sup.phone.replace(/\D/g, '') : '';
        const targetPhone = cleanedPhone.length === 11 ? `55${cleanedPhone}` : cleanedPhone;

        window.open(`https://api.whatsapp.com/send?phone=${targetPhone}&text=${encodedText}`, '_blank');
    };

    if (isLoading) {
        return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: 'var(--flv-bg)' }}>Carregando dados de conclusão...</div>;
    }

    if (!cycle) {
        return (
            <div className="flv-container">
                <FlvHeader title="Erro" hideUser={true} />
                <div className="flv-content" style={{ textAlign: 'center' }}>
                    <h3>Nenhum ciclo ativo para concluir compras.</h3>
                    <Link to="/flv/dashboard" className="flv-btn" style={{ marginTop: '20px' }}>Voltar ao Dashboard</Link>
                </div>
            </div>
        );
    }

    // Calcular resumo dos cards
    const totalItens = consolidatedItems.length;
    const totalUnidades = consolidatedItems.reduce((acc, curr) => acc + curr.totalDemand, 0);
    const totalFornecedores = suppliersSummary.length;
    const lojasAtendidas = Array.from(new Set(consolidatedItems.flatMap(item => item.demands.map(d => d.storeId)))).length;

    const generatedCount = suppliersSummary.filter(s => s.isGenerated).length;

    return (
        <div className="flv-container">
            <FlvHeader title="Concluir compras" hideUser={true} />

            <div className="flv-content">
                <div style={{ marginBottom: '24px' }}>
                    <Link 
                        to={isReadOnly ? "/flv/ciclos" : "/flv/dashboard"} 
                        className="flv-btn flv-btn-outline" 
                        style={{ padding: '8px 16px', borderRadius: '20px' }}
                    >
                        {isReadOnly ? "← Voltar aos Ciclos" : "← Voltar ao ciclo"}
                    </Link>
                </div>


                {/* Tabs de etapas de checkout */}
                <div className="flv-nav-bar" style={{ borderBottom: '1px solid var(--flv-gray-light)', paddingBottom: '12px' }}>
                    <div style={{ display: 'flex', gap: '24px' }}>
                        <span 
                            onClick={() => setStep('CONSOLIDACAO')}
                            style={{ 
                                fontSize: '16px', 
                                fontWeight: '700', 
                                color: step === 'CONSOLIDACAO' ? 'var(--flv-primary)' : 'var(--flv-gray-medium)',
                                borderBottom: step === 'CONSOLIDACAO' ? '3px solid var(--flv-primary)' : 'none',
                                paddingBottom: '12px',
                                cursor: 'pointer'
                            }}
                        >
                            ① Consolidação
                        </span>
                        <span 
                            onClick={() => setStep('FORNECEDOR')}
                            style={{ 
                                fontSize: '16px', 
                                fontWeight: '700', 
                                color: step === 'FORNECEDOR' ? 'var(--flv-primary)' : 'var(--flv-gray-medium)',
                                borderBottom: step === 'FORNECEDOR' ? '3px solid var(--flv-primary)' : 'none',
                                paddingBottom: '12px',
                                cursor: 'pointer'
                            }}
                        >
                            ② Por fornecedor
                        </span>
                    </div>
                </div>

                {/* ETAPA 1: CONSOLIDAÇÃO */}
                {step === 'CONSOLIDACAO' && (
                    <div>
                        {/* Cards Resumo */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '24px', marginTop: '16px' }}>
                            <div className="flv-card-detail" style={{ padding: '16px 24px', margin: 0 }}>
                                <span style={{ fontSize: '28px', fontWeight: '800', display: 'block' }}>{totalItens}</span>
                                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>itens de compra</span>
                            </div>
                            <div className="flv-card-detail" style={{ padding: '16px 24px', margin: 0 }}>
                                <span style={{ fontSize: '28px', fontWeight: '800', display: 'block' }}>{totalUnidades}</span>
                                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>unidades no ciclo</span>
                            </div>
                            <div className="flv-card-detail" style={{ padding: '16px 24px', margin: 0 }}>
                                <span style={{ fontSize: '28px', fontWeight: '800', display: 'block' }}>{totalFornecedores}</span>
                                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>fornecedores</span>
                            </div>
                            <div className="flv-card-detail" style={{ padding: '16px 24px', margin: 0 }}>
                                <span style={{ fontSize: '28px', fontWeight: '800', display: 'block' }}>{lojasAtendidas}</span>
                                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>lojas atendidas</span>
                            </div>
                        </div>

                        {/* Botões de Importação e Exportação Excel */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginBottom: '16px' }}>
                            {!isReadOnly && (
                                <>
                                    <input 
                                        type="file" 
                                        accept=".xlsx,.xls" 
                                        id="import-excel-file" 
                                        style={{ display: 'none' }} 
                                        onChange={handleImportExcel} 
                                    />
                                    <button 
                                        className="flv-btn flv-btn-outline" 
                                        disabled={isImporting}
                                        onClick={() => document.getElementById('import-excel-file')?.click()}
                                    >
                                        📥 {isImporting ? 'Importando...' : 'Importar Excel'}
                                    </button>
                                </>
                            )}
                            <button 
                                className="flv-btn flv-btn-outline" 
                                disabled={isExporting}
                                onClick={handleExportExcel}
                            >
                                📤 {isExporting ? 'Exportando...' : 'Exportar Excel'}
                            </button>
                        </div>

                        {/* Tabela de Consolidação */}
                        <div className="flv-card-detail">
                            <table className="flv-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '40px' }}></th>
                                        <th>Item</th>
                                        <th>Fornecedor Padrão</th>
                                        <th>Qtd. Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {consolidatedItems.map(item => {
                                        const isExpanded = expandedItem === item.productId;
                                        return (
                                            <React.Fragment key={item.productId}>
                                                <tr>
                                                    <td>
                                                        <button 
                                                            style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '16px', fontWeight: '700' }}
                                                            onClick={() => setExpandedItem(isExpanded ? null : item.productId)}
                                                        >
                                                            {isExpanded ? '▼' : '▶'}
                                                        </button>
                                                    </td>
                                                    <td>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                                            <img 
                                                                className="flv-thumbnail" 
                                                                src={item.photoUrl ? item.photoUrl : 'https://placehold.co/100x100?text=FLV'} 
                                                                alt={item.productName} 
                                                                onError={(e) => {
                                                                    (e.target as HTMLImageElement).src = 'https://placehold.co/100x100?text=FLV';
                                                                }}
                                                            />
                                                            <div>
                                                                <span className="flv-item-desc">{item.productName}</span>
                                                                <span className="flv-item-sub">{item.categoryName} · cx ({Number(item.boxWeight)} kg)</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <select 
                                                            className="flv-form-control" 
                                                            style={{ width: '280px' }} 
                                                            value={item.defaultSupplierId || ''} 
                                                            onChange={e => handleSupplierChange(item.productId, e.target.value)}
                                                            disabled={isReadOnly}
                                                        >
                                                            <option value="" disabled>Selecione um fornecedor</option>
                                                            {allSuppliers.map(sup => (
                                                                <option key={sup.id} value={sup.id}>{sup.name}</option>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td style={{ fontWeight: '800', fontSize: '16px' }}>
                                                        {item.totalDemand} {item.unit}
                                                        {item.wasAdjusted && item.originalDemand !== undefined && (
                                                            <div style={{ fontSize: '11px', fontWeight: 'normal', color: 'var(--flv-gray-medium)', marginTop: '2px' }}>
                                                                Original: {item.originalDemand} {item.unit} (Ajustado)
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>

                                                {/* Detalhamento de Demanda por Loja */}
                                                {isExpanded && (
                                                    <tr>
                                                        <td colSpan={4} style={{ backgroundColor: 'var(--flv-bg)', padding: '16px 40px' }}>
                                                            <div style={{ fontWeight: '700', fontSize: '13px', marginBottom: '8px', color: 'var(--flv-gray-medium)' }}>
                                                                DEMANDA POR LOJA ({item.demands.length} LOJAS)
                                                            </div>
                                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '12px' }}>
                                                                {item.demands.map((dem, dIdx) => (
                                                                    <div key={dIdx} style={{ backgroundColor: 'var(--flv-white)', border: '1px solid var(--flv-gray-light)', padding: '8px 12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                                        <div>
                                                                            <span className="flv-badge-code" style={{ fontSize: '10px', padding: '2px 4px' }}>{dem.storeCode}</span>
                                                                            <span style={{ fontSize: '12px', fontWeight: '600', marginLeft: '6px' }}>{dem.storeName}</span>
                                                                        </div>
                                                                        <span style={{ fontSize: '12px', fontWeight: '800' }}>{dem.orderedQty} {dem.unit}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer de Navegação */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
                            <button className="flv-btn" onClick={() => setStep('FORNECEDOR')}>
                                Avançar para Fornecedores →
                            </button>
                        </div>
                    </div>
                )}

                {/* ETAPA 2: POR FORNECEDOR */}
                {step === 'FORNECEDOR' && (
                    <div style={{ marginTop: '16px' }}>
                        <p style={{ color: 'var(--flv-gray-medium)', marginBottom: '16px', fontSize: '14px' }}>
                            Revise os pedidos agrupados por fornecedor. Ao gerar, você recebe um link com token para enviar ao fornecedor por WhatsApp ou e-mail — contendo o pedido detalhado.
                        </p>
                        <div style={{ fontWeight: '700', fontSize: '14px', marginBottom: '24px' }}>
                            Progresso: {generatedCount} de {totalFornecedores} pedidos gerados
                        </div>

                        {/* Grid de Fornecedores */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '24px' }}>
                            {suppliersSummary.map(sup => (
                                <div className="flv-card-detail" key={sup.supplierId} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '320px', margin: 0 }}>
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                            <div className="flv-avatar" style={{ width: '44px', height: '44px', fontSize: '16px', fontWeight: '800', backgroundColor: 'var(--flv-primary)', color: '#fff' }}>
                                                {sup.supplierName.substring(0, 2)}
                                            </div>
                                            <div>
                                                <h3 style={{ margin: 0, fontSize: '16px' }}>{sup.supplierName}</h3>
                                                <span style={{ fontSize: '12px', color: 'var(--flv-gray-medium)' }}>
                                                    {sup.email} · {sup.phone}
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--flv-gray-medium)', marginBottom: '8px' }}>
                                            PEDIDO ({sup.itemsCount} itens · {sup.totalVolume} un)
                                        </div>

                                        {/* Lista de itens consolidada */}
                                        <div style={{ backgroundColor: 'var(--flv-bg)', padding: '12px', borderRadius: '8px', maxHeight: '120px', overflowY: 'auto', marginBottom: '16px' }}>
                                            <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '13px' }}>
                                                {sup.items.map((it, idx) => (
                                                    <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: idx < sup.items.length - 1 ? '1px solid #e2ded5' : 'none' }}>
                                                        <span>{it.productName}</span>
                                                        <span style={{ fontWeight: '700' }}>{it.quantity} {it.unit}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    {/* Estado do Pedido */}
                                    <div>
                                        {!sup.isGenerated ? (
                                            <button 
                                                className="flv-btn" 
                                                style={{ width: '100%', justifyContent: 'center' }} 
                                                onClick={() => handleGeneratePO(sup.supplierId)}
                                                disabled={isReadOnly}
                                            >
                                                {isReadOnly ? 'Pedido não gerado' : '✓ Confirmar e gerar pedido'}
                                            </button>
                                        ) : (
                                            <div style={{ borderTop: '1px solid var(--flv-gray-light)', paddingTop: '12px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                                    <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--flv-success)' }}>
                                                        ✓ Pedido gerado · {sup.po?.code}
                                                    </span>
                                                    <span style={{ fontSize: '11px', fontWeight: '700', backgroundColor: 'var(--flv-bg)', padding: '2px 8px', borderRadius: '4px' }}>
                                                        {sup.po?.status}
                                                    </span>
                                                </div>

                                                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                                                    <button 
                                                        className="flv-btn flv-btn-outline" 
                                                        style={{ flex: 1, padding: '8px 12px', fontSize: '12px', justifyContent: 'center' }}
                                                        onClick={() => handleCopyLink(sup.po!.token)}
                                                    >
                                                        Copiar link
                                                    </button>
                                                    <a 
                                                        href={`/flv/fornecedor/${sup.po?.token}`} 
                                                        target="_blank" 
                                                        rel="noreferrer"
                                                        className="flv-btn flv-btn-outline" 
                                                        style={{ flex: 1, padding: '8px 12px', fontSize: '12px', justifyContent: 'center', textDecoration: 'none' }}
                                                    >
                                                        Abrir portal...
                                                    </a>
                                                </div>

                                                <button 
                                                    className="flv-btn flv-btn-success" 
                                                    style={{ width: '100%', justifyContent: 'center' }}
                                                    onClick={() => handleSendWhatsApp(sup)}
                                                >
                                                    Enviar por WhatsApp
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer de Navegação */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '32px', borderTop: '1px solid var(--flv-gray-light)', paddingTop: '16px' }}>
                            <button className="flv-btn flv-btn-outline" onClick={() => setStep('CONSOLIDACAO')}>
                                ← Revisar consolidação
                            </button>
                            
                            {!isReadOnly ? (
                                <button className="flv-btn flv-btn-success" onClick={handleConcludeCycle}>
                                    🏁 Concluir ciclo
                                </button>
                            ) : (
                                <span style={{ color: 'var(--flv-success)', fontWeight: '700' }}>✓ Ciclo Concluído (Apenas Leitura)</span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FlvCheckoutPage;
