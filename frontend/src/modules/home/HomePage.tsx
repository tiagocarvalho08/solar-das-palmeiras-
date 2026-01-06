import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../core/ui/Card';
import { Badge } from '../../core/ui/Badge';
import { LayoutGrid, Download } from 'lucide-react';
// import { useTranslation } from 'react-i18next';

interface Module {
    id: string;
    name: string;
    description: string;
    version: string;
    createdAt: string;
}

export function HomePage() {
    // const { t } = useTranslation();
    const [recentModules, setRecentModules] = useState<Module[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch('http://localhost:3000/api/modules/recent') // Adjust URL if needed or use environment variable
            .then(res => res.json())
            .then(data => {
                setRecentModules(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to fetch recent modules', err);
                setLoading(false);
            });
    }, []);

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground">
                        Bem-vindo ao SquadForge
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Explore os módulos adicionados recentemente à plataforma.
                    </p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {loading ? (
                    <p>Carregando módulos...</p>
                ) : recentModules.length > 0 ? (
                    recentModules.map((module) => (
                        <Card key={module.id} padding="none" className="hover:shadow-lg transition-shadow duration-200">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {module.name}
                                </CardTitle>
                                <Badge variant="neutral">{module.version}</Badge>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <LayoutGrid className="h-8 w-8 text-primary mb-2" />
                                </div>
                                <CardDescription className="line-clamp-2 min-h-[40px]">
                                    {module.description || 'Sem descrição.'}
                                </CardDescription>
                                <p className="text-xs text-muted-foreground mt-4">
                                    Adicionado em: {new Date(module.createdAt).toLocaleDateString()}
                                </p>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full text-center p-12 border-2 border-dashed rounded-lg">
                        <Download className="mx-auto h-12 w-12 text-muted-foreground" />
                        <h3 className="mt-2 text-sm font-semibold text-foreground">Nenhum módulo recente</h3>
                        <p className="mt-1 text-sm text-muted-foreground">Não foram encontrados módulos adicionados nos últimos 30 dias.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
