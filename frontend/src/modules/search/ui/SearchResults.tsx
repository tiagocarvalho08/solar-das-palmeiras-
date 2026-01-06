import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { searchModules, type SearchResult } from '../api/searchApi';
import { useTranslation } from 'react-i18next'; // Assuming translation use

export const SearchResults = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const { t } = useTranslation();

    useEffect(() => {
        const fetchResults = async () => {
            if (!query) {
                setResults([]);
                return;
            }
            setLoading(true);
            try {
                const data = await searchModules(query);
                setResults(data);
            } catch (error) {
                console.error("Search failed", error);
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [query]);

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">{t('search:results_title', { query })}</h1>
            <p className="text-gray-500 mb-6">Found {results.length} results for "{query}"</p>

            {loading ? (
                <div>Loading...</div>
            ) : (
                <div className="space-y-4">
                    {results.length > 0 ? (
                        results.map((result) => {
                            return (
                                <div key={result.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                                    <div className="mb-4">
                                        <h3 className="text-xl font-semibold text-gray-900">{result.name}</h3>
                                        <p className="text-gray-500 mt-1">{result.description}</p>
                                    </div>

                                    {result.menuItems && result.menuItems.length > 0 ? (
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            {result.menuItems.map((item) => (
                                                <Link
                                                    key={item.key}
                                                    to={item.path}
                                                    className="group flex flex-col p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all"
                                                >
                                                    <span className="text-blue-600 font-medium group-hover:underline flex items-center gap-2">
                                                        {item.path}
                                                        {/* Ideally render icon here if we could map string to component */}
                                                    </span>
                                                    {(item as any).description && (
                                                        <span className="text-sm text-gray-600 mt-1">{(item as any).description}</span>
                                                    )}
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="mt-4">
                                            <Link to={`/${result.key}`} className="text-blue-600 hover:underline">
                                                Go to module
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <p>{t('search:no_results')}</p>
                    )}
                </div>
            )}
        </div>
    );
};
