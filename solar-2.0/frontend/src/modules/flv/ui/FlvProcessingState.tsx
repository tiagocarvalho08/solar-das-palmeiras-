import React, { useEffect, useMemo, useState } from 'react';

interface FlvProcessingStateProps {
    title: string;
    steps?: string[];
    variant?: 'page' | 'inline';
}

const defaultSteps = [
    'Localizando ciclo de compras...',
    'Analisando lojas ativas...',
    'Percorrendo produtos cadastrados...',
    'Sincronizando pedidos das lojas...',
    'Calculando progresso do ciclo...',
    'Preparando painel de acompanhamento...'
];

export const FlvProcessingState: React.FC<FlvProcessingStateProps> = ({ title, steps, variant = 'page' }) => {
    const messages = useMemo(() => steps && steps.length > 0 ? steps : defaultSteps, [steps]);
    const [stepIndex, setStepIndex] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setStepIndex(current => (current + 1) % messages.length);
        }, 1500);

        return () => window.clearInterval(timer);
    }, [messages.length]);

    return (
        <div className={`flv-processing-shell ${variant === 'inline' ? 'inline' : ''}`}>
            <div className={`flv-processing-card ${variant === 'inline' ? 'inline' : ''}`}>
                <div className="flv-logo-badge flv-processing-logo">FLV</div>
                <div>
                    <h2>{title}</h2>
                    <p>{messages[stepIndex]}</p>
                </div>
                <div className="flv-processing-track" aria-hidden="true">
                    <div className="flv-processing-bar" />
                </div>
                <span className="flv-processing-note">
                    Esta etapa pode levar alguns instantes quando há muitas lojas e produtos.
                </span>
            </div>
        </div>
    );
};

export default FlvProcessingState;
