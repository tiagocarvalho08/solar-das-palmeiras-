import React, { useEffect, useState } from 'react';
import { useFieldMapper } from '../utils/useFieldMapper';
import { HeroSession } from '../../../core/ui/portal-sessions/HeroSession';
import { FeaturesSession } from '../../../core/ui/portal-sessions/FeaturesSession';
import { ModuleEmbedSession } from '../../../core/ui/portal-sessions/ModuleEmbedSession';
import { BannerSession } from '../../../core/ui/portal-sessions/BannerSession';
import { CardGridSession } from '../../../core/ui/portal-sessions/CardGridSession';
import { TestimonialsSession } from '../../../core/ui/portal-sessions/TestimonialsSession';
import { MenuSession } from '../../../core/ui/portal-sessions/MenuSession';
import { FooterSession } from '../../../core/ui/portal-sessions/FooterSession';
import { ChecklistSession } from '../../../core/ui/portal-sessions/ChecklistSession';
import { SplitContentSession } from '../../../core/ui/portal-sessions/SplitContentSession';
import { StatsSession } from '../../../core/ui/portal-sessions/StatsSession';
import { TeamSession } from '../../../core/ui/portal-sessions/TeamSession';
import { FooterMenuSession } from '../../../core/ui/portal-sessions/FooterMenuSession';
import { FaqSession } from '../../../core/ui/portal-sessions/FaqSession';
import { PricingSession } from '../../../core/ui/portal-sessions/PricingSession';
import { CookieConsentSession } from '../../../core/ui/portal-sessions/CookieConsentSession';
import { HtmlSession } from '../../../core/ui/portal-sessions/HtmlSession';

interface SessionRendererProps {
    session: {
        id: string;
        session_type: string;
        fields: Array<{
            field_key: string;
            text_value: string;
        }>;
    };
}

export const SessionRenderer: React.FC<SessionRendererProps> = ({ session }) => {
    const { mapFieldsToProps } = useFieldMapper();
    const [finalProps, setFinalProps] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    // Converte array de fields para objeto chave-valor
    const fields = session.fields?.reduce((acc: any, f: any) => {
        acc[f.field_key] = f.text_value;
        return acc;
    }, {}) || {};

    const isSticky = fields.isSticky === 'true' || fields.isSticky === true;
    const isMenu = session.session_type === 'menu';
    const dataSourceMode = fields.data_source_mode || 'manual';

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);

            try {
                if (dataSourceMode === 'json' && fields.json_content) {
                    try {
                        const parsed = JSON.parse(fields.json_content);
                        setFinalProps(parsed);
                    } catch (e) {
                        console.error('JSON Parse Error:', e);
                        // Fallback to manual
                        setFinalProps(mapFieldsToProps(session.session_type, fields));
                    }
                } else if (dataSourceMode === 'api' && fields.api_url) {
                    try {
                        const headers: HeadersInit = {};
                        if (fields.api_use_token === 'true') {
                            const token = localStorage.getItem('token'); // Simplificado, ideal usar hook de auth
                            if (token) {
                                headers['Authorization'] = `Bearer ${token}`;
                            }
                        }

                        const res = await fetch(fields.api_url, { headers });
                        if (!res.ok) throw new Error(`API Error: ${res.status}`);
                        const data = await res.json();
                        setFinalProps(data);
                    } catch (e: any) {
                        console.error('API Fetch Error:', e);
                        // Fallback? Ou mostrar erro? Por enquanto fallback manual
                        setFinalProps(mapFieldsToProps(session.session_type, fields));
                    }
                } else {
                    // Manual Mode
                    setFinalProps(mapFieldsToProps(session.session_type, fields));
                }
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [dataSourceMode, fields.json_content, fields.api_url, fields.api_use_token, session.session_type]); // Dependencies

    if (loading) return <div className="p-8 text-center text-gray-400">Loading session data...</div>;
    // Opcional: Renderizar erro se houver, ou apenas renderizar o componente com fallback
    if (!finalProps) return null;

    const anchorId = (session as any).anchor_id || `${session.session_type}_${(session as any).order_index + 1}`;

    const renderSession = () => {
        switch (session.session_type) {
            case 'menu': return <MenuSession key={session.id} {...finalProps} />;
            case 'checklist': return <ChecklistSession key={session.id} {...finalProps} />;
            case 'split-content': return <SplitContentSession key={session.id} {...finalProps} />;
            case 'stats': return <StatsSession key={session.id} {...finalProps} />;
            case 'team': return <TeamSession key={session.id} {...finalProps} />;
            case 'footer-menu': return <FooterMenuSession key={session.id} {...finalProps} />;
            case 'hero': return <HeroSession key={session.id} {...finalProps} />;
            case 'features': return <FeaturesSession key={session.id} {...finalProps} />;
            case 'banner': return <BannerSession key={session.id} {...finalProps} />;
            case 'card-grid': return <CardGridSession key={session.id} {...finalProps} />;
            case 'testimonials': return <TestimonialsSession key={session.id} {...finalProps} />;
            case 'footer': return <FooterSession key={session.id} {...finalProps} />;
            case 'module-embed': return <ModuleEmbedSession key={session.id} {...finalProps} />;
            case 'faq': return <FaqSession key={session.id} {...finalProps} />;
            case 'pricing': return <PricingSession key={session.id} {...finalProps} />;
            case 'cookie-consent': return <CookieConsentSession key={session.id} {...finalProps} />;
            case 'html': return <HtmlSession key={session.id} {...finalProps} />;
            default: return null;
        }
    };

    return (
        <section
            id={anchorId}
            className={`${isMenu && isSticky ? 'sticky top-0 z-[100] shadow-sm' : 'relative'} scroll-mt-20`}
        >
            {renderSession()}
        </section>
    );
};
