import React from 'react';

interface ChartPoint {
    date: string;
    stock: number;
    consumption: number;
    incomingQty?: number;
    isProjection: boolean;
}

interface FlvConsumptionChartProps {
    points: ChartPoint[];
}

export const FlvConsumptionChart: React.FC<FlvConsumptionChartProps> = ({ points }) => {
    if (!points || points.length === 0) {
        return <div style={{ height: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>Sem dados</div>;
    }

    const width = 500;
    const height = 120;
    const paddingLeft = 35;
    const paddingRight = 15;
    const paddingTop = 15;
    const paddingBottom = 25;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    // Encontrar maior valor de estoque para escala Y
    const maxStock = Math.max(...points.map(p => p.stock), 20); // Fallback mínimo de 20 para evitar divisão por zero

    // Mapear pontos para coordenadas SVG (x, y)
    const svgPoints = points.map((p, idx) => {
        const x = paddingLeft + (idx / (points.length - 1)) * chartWidth;
        const y = height - paddingBottom - (p.stock / maxStock) * chartHeight;
        return {
            x,
            y,
            date: p.date,
            stock: p.stock,
            incomingQty: p.incomingQty || 0,
            isProjection: p.isProjection
        };
    });

    // Dividir pontos em histórico e projeção para desenhar linhas separadas
    const historyPoints = svgPoints.filter(p => !p.isProjection);
    const projectionPoints = svgPoints.filter((p, idx) => {
        // Incluir o último ponto do histórico para conectar as linhas
        const prevPoint = svgPoints[idx - 1];
        return p.isProjection || (prevPoint && prevPoint.isProjection);
    });

    // Gerar string do path para histórico
    const buildPath = (pts: typeof svgPoints) => {
        if (pts.length === 0) return '';
        return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    };

    const historyPathStr = buildPath(historyPoints);
    const projectionPathStr = buildPath(projectionPoints);

    // Gerar string do path de preenchimento (gradiente sob a linha)
    const buildAreaPath = (pts: typeof svgPoints) => {
        if (pts.length === 0) return '';
        const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
        const first = pts[0];
        const last = pts[pts.length - 1];
        return `${linePath} L ${last.x} ${height - paddingBottom} L ${first.x} ${height - paddingBottom} Z`;
    };

    const areaPathStr = buildAreaPath(svgPoints);

    // Formatar data abreviada para exibição (ex: DD/MM)
    const formatDate = (dateStr: string) => {
        try {
            const parts = dateStr.split('-');
            if (parts.length === 3) {
                return `${parts[2]}/${parts[1]}`;
            }
            return dateStr;
        } catch {
            return dateStr;
        }
    };

    return (
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
            <defs>
                <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--flv-primary)" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="var(--flv-primary)" stopOpacity="0.0" />
                </linearGradient>
            </defs>

            {/* Linhas de grade sutis */}
            <line x1={paddingLeft} y1={paddingTop} x2={width - paddingRight} y2={paddingTop} stroke="#e9e7e2" strokeWidth="1" />
            <line x1={paddingLeft} y1={paddingTop + chartHeight / 2} x2={width - paddingRight} y2={paddingTop + chartHeight / 2} stroke="#e9e7e2" strokeWidth="1" />
            <line x1={paddingLeft} y1={height - paddingBottom} x2={width - paddingRight} y2={height - paddingBottom} stroke="#e9e7e2" strokeWidth="1" />

            {/* Gradiente sob a linha */}
            {areaPathStr && (
                <path d={areaPathStr} fill="url(#chartAreaGradient)" />
            )}

            {/* Linha do Histórico (Contínua) */}
            {historyPathStr && (
                <path d={historyPathStr} fill="none" stroke="var(--flv-primary)" strokeWidth="3" strokeLinecap="round" />
            )}

            {/* Linha de Projeção (Tracejada) */}
            {projectionPathStr && (
                <path d={projectionPathStr} fill="none" stroke="var(--flv-warning)" strokeWidth="3" strokeDasharray="4 4" strokeLinecap="round" />
            )}

            {/* Eixo Y - Valores máximos e mínimos */}
            <text x={paddingLeft - 6} y={paddingTop + 4} textAnchor="end" fill="var(--flv-gray-medium)" fontSize="10.5" fontWeight="600">{maxStock}</text>
            <text x={paddingLeft - 6} y={height - paddingBottom + 3} textAnchor="end" fill="var(--flv-gray-medium)" fontSize="10.5" fontWeight="600">0</text>

            {/* Pontos círculos e labels de datas */}
            {svgPoints.map((p, idx) => {
                const isDeliveryPoint = idx === svgPoints.length - 1; // Ponto de destaque verde (D+2)
                const showLabel = points.length <= 4 || idx % 2 === 0 || isDeliveryPoint; // Mostrar todas as datas se houver poucos pontos, caso contrário alternar para não embolar

                return (
                    <g key={idx}>
                        {/* Ponto */}
                        <circle 
                            cx={p.x} 
                            cy={p.y} 
                            r={isDeliveryPoint ? 6.5 : p.isProjection ? 4 : 4.5} 
                            fill={isDeliveryPoint ? 'var(--flv-success)' : p.isProjection ? 'var(--flv-warning)' : 'var(--flv-primary)'}
                            stroke={isDeliveryPoint ? '#fff' : 'none'}
                            strokeWidth={isDeliveryPoint ? 2 : 0}
                        />

                        {/* Rótulo de data */}
                        {showLabel && (
                            <text 
                                x={p.x} 
                                y={height - 5} 
                                textAnchor="middle" 
                                fill={p.isProjection ? 'var(--flv-warning)' : 'var(--flv-gray-medium)'} 
                                fontSize="10" 
                                fontWeight={isDeliveryPoint ? '800' : '600'}
                            >
                                {formatDate(p.date)}
                            </text>
                        )}

                        {/* Rótulo de valor sobre o ponto principal de entrega */}
                        {(isDeliveryPoint || p.incomingQty > 0) && (
                            <text 
                                x={p.x} 
                                y={p.y - 9} 
                                textAnchor="middle" 
                                fill={p.incomingQty > 0 ? 'var(--flv-success)' : 'var(--flv-success)'} 
                                fontSize="11" 
                                fontWeight="800"
                            >
                                {p.incomingQty > 0 ? `+${p.incomingQty}` : p.stock}
                            </text>
                        )}
                    </g>
                );
            })}
        </svg>
    );
};

export default FlvConsumptionChart;
