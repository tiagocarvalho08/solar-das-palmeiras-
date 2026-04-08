import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { portalApi } from '../api/portalApi';
import { SessionRenderer } from './SessionRenderer';

interface PageSession {
    id: string;
    session_type: string;
    fields: Array<{
        field_key: string;
        text_value: string;
    }>;
}

interface PortalPage {
    id: string;
    title: string;
    slug: string;
    sessions: PageSession[];
}

export const PortalRenderer: React.FC<{ slug?: string }> = ({ slug: propSlug }) => {
    const { slug: paramSlug } = useParams<{ slug: string }>();
    const slug = propSlug || paramSlug;
    const [page, setPage] = useState<PortalPage | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (slug) {
            portalApi.getPage(slug)
                .then((res: { data: PortalPage }) => setPage(res.data))
                .catch((err: any) => console.error(err))
                .finally(() => setLoading(false));
        }
    }, [slug]);

    if (loading) return null;
    if (!page) return <div className="p-20 text-center">Página não encontrada</div>;

    return (
        <main>
            {page.sessions?.map((session: PageSession) => (
                <SessionRenderer key={session.id} session={session} />
            ))}
        </main>
    );
};
