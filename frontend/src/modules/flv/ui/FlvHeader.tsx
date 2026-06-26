import React from 'react';
import { Link } from 'react-router-dom';

interface FlvHeaderProps {
    title: string;
    subtitle?: string;
    cycleInfo?: string;
    deliveryInfo?: string;
    actionLink?: { label: string; to: string };
    hideUser?: boolean;
}

export const FlvHeader: React.FC<FlvHeaderProps> = ({
    title,
    subtitle,
    cycleInfo,
    deliveryInfo,
    actionLink,
    hideUser = false
}) => {
    return (
        <header className="flv-header">
            <div className="flv-header-left">
                <div className="flv-logo-badge">FLV</div>
                <div className="flv-header-title">
                    <h1>{title}</h1>
                    {subtitle && <span>{subtitle}</span>}
                </div>
            </div>

            <div className="flv-header-right">
                {cycleInfo && (
                    <div className="flv-header-info">
                        <span className="info-label">Ciclo</span>
                        <span className="info-value">{cycleInfo}</span>
                    </div>
                )}
                {deliveryInfo && (
                    <div className="flv-header-info">
                        <span className="info-label">Entrega D+2</span>
                        <span className="info-value">{deliveryInfo}</span>
                    </div>
                )}

                {actionLink && (
                    <Link to={actionLink.to} className="flv-btn flv-btn-outline" style={{ padding: '8px 16px', borderRadius: '20px' }}>
                        {actionLink.label}
                    </Link>
                )}

                {!hideUser && (
                    <div className="flv-avatar" title="Coordenador FLV">
                        CO
                    </div>
                )}
            </div>
        </header>
    );
};

export default FlvHeader;
