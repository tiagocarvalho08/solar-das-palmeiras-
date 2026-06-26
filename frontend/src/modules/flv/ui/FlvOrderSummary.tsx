import React from 'react';

interface FlvOrderSummaryProps {
    deliveryDate: string;
    confirmedCount: number;
    pendingCount: number;
    canceledCount: number;
    onFinalize: () => void;
    isLoading?: boolean;
}

export const FlvOrderSummary: React.FC<FlvOrderSummaryProps> = ({
    deliveryDate,
    confirmedCount,
    pendingCount,
    canceledCount,
    onFinalize,
    isLoading = false
}) => {
    const isButtonDisabled = pendingCount > 0 || isLoading;

    // Formatar data da entrega amigável
    const formatDeliveryDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            // Corrige fuso horário local
            date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
            return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    return (
        <aside className="flv-gestor-sidebar">
            <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--flv-gray-medium)', textTransform: 'uppercase', marginBottom: '16px', letterSpacing: '0.5px' }}>
                Resumo do Pedido
            </h3>
            
            <div style={{ marginBottom: '24px' }}>
                <span style={{ fontSize: '20px', fontWeight: '800', display: 'block' }}>{formatDeliveryDate(deliveryDate)}</span>
                <span style={{ fontSize: '13px', color: 'var(--flv-gray-medium)' }}>entrega · prevista</span>
                <span style={{ display: 'inline-block', backgroundColor: 'rgba(44, 90, 160, 0.08)', color: 'var(--flv-primary)', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700', marginTop: '6px' }}>
                    ① chega em D+2
                </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--flv-gray-light)', borderBottom: '1px solid var(--flv-gray-light)', padding: '16px 0', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                    <span style={{ color: 'var(--flv-gray-medium)' }}>✓ Confirmados</span>
                    <span style={{ fontWeight: '700', color: 'var(--flv-success)' }}>{confirmedCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                    <span style={{ color: 'var(--flv-gray-medium)' }}>● Pendentes</span>
                    <span style={{ fontWeight: '700', color: 'var(--flv-warning)' }}>{pendingCount}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                    <span style={{ color: 'var(--flv-gray-medium)' }}>✗ Cancelados</span>
                    <span style={{ fontWeight: '700', color: 'var(--flv-gray-medium)' }}>{canceledCount}</span>
                </div>
            </div>

            <button 
                className="flv-btn flv-btn-success" 
                onClick={onFinalize}
                disabled={isButtonDisabled}
                style={{ width: '100%', justifyContent: 'center', opacity: isButtonDisabled ? 0.5 : 1, cursor: isButtonDisabled ? 'not-allowed' : 'pointer' }}
            >
                {isLoading ? 'Enviando...' : '⬇ Finalizar pedido'}
            </button>

            {pendingCount > 0 ? (
                <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--flv-danger)', fontWeight: '600', marginTop: '12px' }}>
                    Faltam {pendingCount} itens para finalizar
                </p>
            ) : (
                <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--flv-success)', fontWeight: '600', marginTop: '12px' }}>
                    Tudo respondido! Pronto para enviar.
                </p>
            )}

            <div style={{ marginTop: '24px', backgroundColor: 'var(--flv-bg)', padding: '12px', borderRadius: '8px', fontSize: '11px', color: 'var(--flv-gray-medium)', lineHeight: '1.4' }}>
                💡 <strong>Dica:</strong> A quantidade sugerida vem do consumo médio diário projetado. Você pode alterar livremente e as mudanças ficam salvas para auditoria.
            </div>
        </aside>
    );
};

export default FlvOrderSummary;
