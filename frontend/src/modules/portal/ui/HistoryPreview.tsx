
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { portalApi } from '../api/portalApi';
import { SessionRenderer } from './SessionRenderer';

export const HistoryPreview = () => {
    const { historyId } = useParams<{ historyId: string }>();
    const [pageData, setPageData] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadVersion();
    }, [historyId]);

    const loadVersion = async () => {
        try {
            const { data } = await portalApi.getHistoryVersion(historyId!);
            if (data && data.snapshot) {
                const parsed = JSON.parse(data.snapshot);
                setPageData(parsed);
                // Dynamically update document title / meta
                document.title = `[Versão v${data.version_number}] ${parsed.title}`;
            } else {
                setError('Snapshot não encontrado para esta versão.');
            }
        } catch (err) {
            console.error(err);
            setError('Erro ao carregar versão.');
        }
    };

    if (error) return <div className="p-10 text-center text-red-500 font-bold">{error}</div>;
    if (!pageData) return <div className="p-10 text-center text-gray-500">Carregando visualização...</div>;

    // Reuse similar layout as PublicPage but stripped down or identical
    // PublicPage usually uses MainLayout or just renders sessions? 
    // PublicPage usually has "Menu" session at top.

    return (
        <div className="min-h-screen bg-white">
            <div className="fixed top-0 left-0 w-full bg-orange-100 text-orange-800 text-xs font-bold text-center py-1 z-50 border-b border-orange-200">
                MODO DE VISUALIZAÇÃO: Histórico
            </div>
            <div className="pt-6">
                {pageData.sessions?.map((session: any) => (
                    <SessionRenderer key={session.id || session._tempId} session={session} />
                ))}
            </div>
        </div>
    );
};
