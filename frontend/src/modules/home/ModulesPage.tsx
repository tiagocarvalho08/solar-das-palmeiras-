import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../core/ui/Card';
import { Badge } from '../../core/ui/Badge';
import { Button } from '../../core/ui/Button';
import { Input } from '../../core/ui/Input';
import { LayoutGrid, Download, ExternalLink, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useDebounce } from '../../core/hooks/useDebounce';

interface Module {
    id: string;
    key: string;
    name: string;
    description: string;
    version: string;
    createdAt: string;
}

interface Meta {
    total: number;
    page: number;
    limit: number;
    lastPage: number;
}

export function ModulesPage() {
    const { t } = useTranslation(['home']);
    const navigate = useNavigate();
    const [recentModules, setRecentModules] = useState<Module[]>([]);
    const [loading, setLoading] = useState(true);

    // Pagination & Search State
    const [page, setPage] = useState(1);
    const [limit] = useState(9); // Show 9 items per page (3x3 grid)
    const [search, setSearch] = useState('');
    const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 9, lastPage: 1 });

    const debouncedSearch = useDebounce(search, 500);

    useEffect(() => {
        setLoading(true);
        const queryParams = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
            ...(debouncedSearch && { q: debouncedSearch })
        });

        fetch(`http://localhost:3000/api/v1/modules?${queryParams}`)
            .then(res => res.json())
            .then(data => {
                setRecentModules(data.data || []);
                setMeta(data.meta || { total: 0, page: 1, limit: 9, lastPage: 1 });
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to fetch modules', err);
                setLoading(false);
            });
    }, [page, limit, debouncedSearch]);

    // Reset page when search changes
    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    return (
        <div className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        Módulos
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Catálogo de módulos disponíveis na plataforma.
                    </p>
                </div>
                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('home:searchModules') || 'Buscar módulos...'}
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 min-h-[400px]">
                {loading ? (
                    <div className="col-span-full flex items-center justify-center p-12">
                        <p className="text-muted-foreground animate-pulse">{t('home:loading')}</p>
                    </div>
                ) : recentModules.length > 0 ? (
                    recentModules.map((module) => (
                        <Card
                            key={module.id}
                            padding="none"
                            className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-transparent hover:border-primary/50 relative overflow-hidden"
                            onClick={() => navigate(`/modules/${module.key}`)}
                        >
                            <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />

                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium group-hover:text-primary transition-colors">
                                    {module.name}
                                </CardTitle>
                                <div className="flex items-center gap-2">
                                    <Badge variant="neutral">{module.version}</Badge>
                                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <LayoutGrid className="h-8 w-8 text-primary/60 group-hover:text-primary transition-colors mb-2" />
                                </div>
                                <CardDescription className="line-clamp-2 min-h-[40px] group-hover:text-foreground transition-colors">
                                    {module.description || 'Sem descrição.'}
                                </CardDescription>
                                <p className="text-xs text-muted-foreground mt-4 italic">
                                    {t('home:addedIn')} {new Date(module.createdAt).toLocaleDateString()}
                                </p>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full text-center p-12 border-2 border-dashed rounded-lg">
                        <Download className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-2 text-sm font-semibold text-foreground">{t('home:noModules')}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{t('home:noModulesDesc')}</p>
                    </div>
                )}
            </div>

            {/* Pagination Controls */}
            {meta.lastPage > 1 && (
                <div className="flex items-center justify-between border-t pt-4">
                    <p className="text-sm text-muted-foreground">
                        Mostrando {((page - 1) * limit) + 1} a {Math.min(page * limit, meta.total)} de {meta.total} resultados
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                        >
                            <ChevronLeft className="h-4 w-4 mr-2" />
                            Anterior
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPage(p => Math.min(meta.lastPage, p + 1))}
                            disabled={page === meta.lastPage}
                        >
                            Próximo
                            <ChevronRight className="h-4 w-4 ml-2" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
