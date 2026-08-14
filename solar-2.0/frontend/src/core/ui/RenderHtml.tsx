import React from 'react';

interface RenderHtmlProps {
    html: string;
    className?: string;
    style?: React.CSSProperties;
}

/**
 * Componente para renderizar HTML puro de forma controlada.
 * Por padrão, converte quebras de linha em <br> se não houver tags HTML,
 * ou renderiza o HTML diretamente se tags forem detectadas.
 */
export const RenderHtml: React.FC<RenderHtmlProps> = ({ html, className, style }) => {
    if (!html) return null;

    // Se a string não contém tags HTML (detectado por < e >), 
    // converte \n em <br> para manter compatibilidade com texto puro
    const hasHtmlTags = /<[a-z][\s\S]*>/i.test(html);

    // Garantir que classes de alinhamento do Tailwind funcionem em todos os filhos
    const alignmentClass = className?.includes('text-center') ? 'text-center' : 
                          className?.includes('text-right') ? 'text-right' : 'text-left';

    const mergedStyle: React.CSSProperties = {
        ...style,
        textAlign: alignmentClass === 'text-center' ? 'center' : 
                   alignmentClass === 'text-right' ? 'right' : 'left'
    };

    if (!hasHtmlTags) {
        return (
            <div className={`w-full ${className || ''} ${alignmentClass}`} style={mergedStyle}>
                {html.split('\n').map((line, i) => (
                    <React.Fragment key={i}>
                        {line}
                        {i < html.split('\n').length - 1 && <br />}
                    </React.Fragment>
                ))}
            </div>
        );
    }

    return (
        <div
            className={`w-full ${className || ''} ${alignmentClass}`}
            style={mergedStyle}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
};
