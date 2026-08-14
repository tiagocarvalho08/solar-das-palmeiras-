import { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { searchModules, type SearchResult } from '../api/searchApi';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../core/ui/Card';
import * as Icons from 'lucide-react';

export const SearchResults = () => {
    const [searchParams] = useSearchParams();
    const query = searchParams.get('q') || '';
    const [results, setResults] = useState<SearchResult[]>([]);
    const [loading, setLoading] = useState(false);
    const { t } = useTranslation(['search', 'home']);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchResults = async () => {
            if (!query) {
                setResults([]);
                return;
            }
            setLoading(true);
            try {
                const response = await searchModules(query);
                setResults(response.data);
            } catch (error) {
                console.error("Search failed", error);
            } finally {
                setLoading(false);
            }
        };

        fetchResults();
    }, [query]);

    const getIcon = (iconName?: string) => {
        if (!iconName) return Icons.Circle;
        const IconComponent = (Icons as any)[iconName];
        return IconComponent ? IconComponent : Icons.Circle;
    };

    return (
        <div className="p-6 space-y-8 max-w-7xl mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        {t('search:results_title', { query })}
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        {t('search:found_results', { count: results.length, query })}
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center p-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            ) : (
                <div className="grid gap-6">
                    {results.length > 0 ? (
                        results.map((result) => (
                            <Card
                                key={result.id}
                                padding="none"
                                className="group hover:shadow-xl transition-all duration-300 border-transparent hover:border-primary/50 relative overflow-hidden"
                            >
                                <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />

                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                                            <Icons.LayoutGrid size={24} />
                                        </div>
                                        <div>
                                            <CardTitle className="text-xl font-bold group-hover:text-primary transition-colors">
                                                {result.name}
                                            </CardTitle>
                                            <CardDescription className="line-clamp-1">
                                                {result.description}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => navigate(`/modules/${result.key}`)}
                                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-primary flex items-center gap-2 text-sm font-medium"
                                    >
                                        {t('search:go_to_module')}
                                        <Icons.ExternalLink size={16} />
                                    </button>
                                </CardHeader>

                                <CardContent>
                                    {result.menuItems && result.menuItems.length > 0 && (
                                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-2">
                                            {result.menuItems.map((item, idx) => {
                                                const Icon = getIcon(item.icon);
                                                return (
                                                    <Link
                                                        key={`${result.id}-menu-${idx}`}
                                                        to={item.route || (item as any).path}
                                                        className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-primary/30 hover:bg-primary/5 transition-all group/menu"
                                                    >
                                                        <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 group-hover/menu:bg-primary/10 group-hover/menu:text-primary transition-colors">
                                                            <Icon size={18} />
                                                        </div>
                                                        <div className="flex flex-col min-w-0">
                                                            <span className="text-sm font-semibold text-gray-900 group-hover/menu:text-primary transition-colors truncate">
                                                                {item.title || (item as any).label}
                                                            </span>
                                                            <span className="text-[10px] text-gray-500 truncate uppercase tracking-wider">
                                                                {item.route || (item as any).path}
                                                            </span>
                                                        </div>
                                                        <Icons.ArrowRight size={12} className="ml-auto opacity-0 group-hover/menu:opacity-100 -translate-x-2 group-hover/menu:translate-x-0 transition-all text-primary" />
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))
                    ) : (
                        <div className="text-center py-20 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                            <Icons.Search className="mx-auto text-gray-300 mb-4" size={48} />
                            <h3 className="text-lg font-semibold text-gray-900">{t('search:no_results')}</h3>
                            <p className="text-gray-500 max-w-xs mx-auto mt-2">
                                Tente buscar por outros termos ou verifique se o módulo está registrado.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
