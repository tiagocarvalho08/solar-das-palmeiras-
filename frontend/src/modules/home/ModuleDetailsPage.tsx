import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '../../core/ui/Card';
import { Badge } from '../../core/ui/Badge';
import { Button } from '../../core/ui/Button';
import { ChevronLeft, Info, History, Layers, BookOpen } from 'lucide-react';
import { MarkdownViewer } from '../../core/ui/MarkdownViewer';

interface ModuleRelease {
    id: string;
    version: string;
    notes: string;
    createdAt: string;
}

interface ModuleDependency {
    id: string;
    name: string;
    key: string;
}

interface Module {
    id: string;
    key: string;
    name: string;
    description: string;
    version: string;
    readme: string;
    dependencies: ModuleDependency[];
    releases: ModuleRelease[];
}

export function ModuleDetailsPage() {
    const { key } = useParams<{ key: string }>();
    const { t } = useTranslation(['home']);
    const navigate = useNavigate();
    const [module, setModule] = useState<Module | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(`http://localhost:3000/api/v1/modules/${key}`)
            .then(res => res.json())
            .then(data => {
                setModule(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to fetch module details', err);
                setLoading(false);
            });
    }, [key]);

    if (loading) {
        return (
            <div className="p-6">
                <p>{t('home:loading')}</p>
            </div>
        );
    }

    if (!module) {
        return (
            <div className="p-6">
                <Button variant="secondary" onClick={() => navigate('/modules')} className="mb-4">
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    {t('home:details.back')}
                </Button>
                <p>Module not found.</p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="secondary" size="sm" onClick={() => navigate('/modules')}>
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground">
                            {module.name}
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {t('home:details.key')}: <code className="bg-muted px-1 rounded text-primary">{module.key}</code>
                        </p>
                    </div>
                </div>
                <Badge variant="neutral" className="text-lg py-1 px-3">
                    v{module.version}
                </Badge>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-6">
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-xl">
                                <Info className="h-5 w-5 text-primary" />
                                {t('home:details.description')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-lg leading-relaxed text-foreground">
                                {module.description || 'Sem descrição.'}
                            </p>

                            {module.dependencies && module.dependencies.length > 0 && (
                                <div className="mt-8 pt-6 border-t border-dashed flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-muted-foreground mr-2">
                                        {t('home:details.dependencies')}:
                                    </span>
                                    {module.dependencies.map(dep => (
                                        <Badge
                                            key={dep.key || dep.id}
                                            variant="info"
                                            className="cursor-pointer hover:bg-sky-200 transition-colors"
                                            onClick={() => navigate(`/modules/${dep.key}`)}
                                        >
                                            <Layers className="h-3 w-3 mr-1.5" />
                                            {dep.name}
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {module.readme && (
                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-xl">
                                    <BookOpen className="h-5 w-5 text-primary" />
                                    {t('home:details.documentation')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <MarkdownViewer content={module.readme} />
                            </CardContent>
                        </Card>
                    )}
                </div>

                <div className="space-y-6">
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-xl">
                                <History className="h-5 w-5 text-primary" />
                                {t('home:details.history')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {module.releases && module.releases.length > 0 ? (
                                module.releases
                                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                    .map((release) => (
                                        <div key={release.id} className="border-l-2 border-primary/20 pl-4 py-1 relative">
                                            <div className="absolute w-2 h-2 bg-primary rounded-full -left-[5px] top-2 shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="font-bold text-foreground">v{release.version}</span>
                                                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                                                    {new Date(release.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                                                {release.notes}
                                            </div>
                                        </div>
                                    ))
                            ) : (
                                <p className="text-sm text-muted-foreground italic">
                                    {t('home:details.noNotes')}
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
