import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../core/ui/Card';
import { Badge } from '../../core/ui/Badge';
import { LayoutGrid, Download, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface Module {
    id: string;
    key: string;
    name: string;
    description: string;
    version: string;
    createdAt: string;
}

export function ModulesPage() {
    const { t } = useTranslation(['home']); // Keeping 'home' namespace for now or 'modules'
    const navigate = useNavigate();
    const [recentModules, setRecentModules] = useState<Module[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('http://localhost:3000/api/v1/modules') // Fetching ALL modules for the catalog, or keep recent? Request said "home da aplicação" which usually implies the full list or dashboard. But the previous code was /recent. Let's use /modules (findAll) to show all available modules in the catalog.
            .then(res => res.json())
            .then(data => {
                setRecentModules(data.data || []); // Handle paginated result
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to fetch modules', err);
                setLoading(false);
            });
    }, []);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        Módulos
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Catálogo de módulos disponíveis na plataforma.
                    </p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {loading ? (
                    <p>{t('home:loading')}</p>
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
        </div>
    );
}
