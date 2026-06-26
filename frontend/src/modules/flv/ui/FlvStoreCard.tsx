import React from 'react';
import FlvProgressBar from './FlvProgressBar';

interface FlvStoreCardProps {
    code: string;
    name: string;
    region: string;
    cd: string;
    progress: number;
    status: string;
    itemsCount: string;
    onClick: () => void;
}

export const FlvStoreCard: React.FC<FlvStoreCardProps> = ({
    code,
    name,
    region,
    cd,
    progress,
    status,
    itemsCount,
    onClick
}) => {
    // Label textual amigável para o status
    const getStatusLabel = () => {
        if (status === 'CONCLUIDO') return 'Concluído';
        if (status === 'EM_ANDAMENTO') return 'Em andamento';
        return 'Pendente';
    };

    return (
        <div className="flv-store-card" onClick={onClick}>
            <div className="flv-store-card-header">
                <div>
                    <span className="flv-badge-code">{code}</span>
                    <h3 className="flv-store-name" style={{ margin: '8px 0 0' }}>{name}</h3>
                </div>
                <span 
                    style={{ 
                        fontSize: '12px', 
                        fontWeight: '700',
                        color: status === 'CONCLUIDO' ? 'var(--flv-success)' : status === 'EM_ANDAMENTO' ? 'var(--flv-warning)' : 'var(--flv-danger)'
                    }}
                >
                    ● {getStatusLabel()}
                </span>
            </div>
            
            <div className="flv-store-details">
                <span>SR · CD {cd} · {region}</span>
            </div>

            <FlvProgressBar 
                progress={progress} 
                labelText={`${progress}% respondido`}
                subLabelText={itemsCount}
            />
        </div>
    );
};

export default FlvStoreCard;
