import React from 'react';

interface FlvProgressBarProps {
    progress: number;
    labelText?: string;
    subLabelText?: string;
}

export const FlvProgressBar: React.FC<FlvProgressBarProps> = ({
    progress,
    labelText,
    subLabelText
}) => {
    // Escolhe a cor baseada no progresso
    let barColor = 'var(--flv-danger)'; // 0%
    if (progress === 100) {
        barColor = 'var(--flv-success)';
    } else if (progress > 0) {
        barColor = 'var(--flv-warning)';
    }

    return (
        <div className="flv-store-progress-container" style={{ width: '100%' }}>
            {(labelText || subLabelText) && (
                <div className="flv-progress-text">
                    {labelText && <span>{labelText}</span>}
                    {subLabelText && <span style={{ color: 'var(--flv-gray-medium)' }}>{subLabelText}</span>}
                </div>
            )}
            <div className="flv-progress-bar-bg">
                <div 
                    className="flv-progress-bar-fill" 
                    style={{ 
                        width: `${progress}%`,
                        backgroundColor: barColor
                    }}
                />
            </div>
        </div>
    );
};

export default FlvProgressBar;
