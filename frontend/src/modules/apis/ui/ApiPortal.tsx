import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apisApi } from '../api/apisApi';
import {
    Input,
    Badge,
    PageHeader,
    Card,
    Button
} from '../../../core/ui';
import { Search, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const ApiPortal: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [apis, setApis] = useState<any[]>([]);
    const [modules, setModules] = useState<any[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

    const loadData = async (query = '') => {
        setLoading(true);
        try {
            const [apisData, modulesData] = await Promise.all([
                query ? apisApi.search(query) : apisApi.findAll(),
                apisApi.fetchModules()
            ]);

            setApis(apisData);
            setModules(modulesData);

            // Auto expand if searching
            if (query) {
                const expandMap: Record<string, boolean> = {};
                modulesData.forEach((m: any) => {
                    const hasApis = apisData.some((api: any) => api.module?.id === m.id || api.moduleId === m.id);
                    const matchModule = m.name.toLowerCase().includes(query.toLowerCase());
                    if (hasApis || matchModule) {
                        expandMap[m.name] = true;
                    }
                });
                setExpandedModules(expandMap);
            }
        } catch (error) {
            console.error('Failed to load portal data', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        loadData(search);
    };

    const toggleModule = (moduleName: string) => {
        setExpandedModules(prev => ({
            ...prev,
            [moduleName]: !prev[moduleName]
        }));
    };

    // Grouping logic: Iterate over ALL modules
    const groupedData = modules.map(m => {
        const moduleApis = apis.filter(api => api.module?.id === m.id || api.moduleId === m.id);
        return {
            ...m,
            apis: moduleApis
        };
    }).sort((a, b) => a.name.localeCompare(b.name));

    // Handle APIs without module (if any) - "Sem Módulo"
    const apisWithoutModule = apis.filter(api => !api.module && !api.moduleId);
    if (apisWithoutModule.length > 0 && !search) {
        groupedData.push({
            id: 'no-module',
            name: t('apis:portal.noModule', 'Sem Módulo'),
            description: '',
            apis: apisWithoutModule
        } as any);
    }

    return (
        <div className="p-6 space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
            <PageHeader
                title={t('apis:portal.title', 'Portal de APIs')}
                subtitle={t('apis:portal.description', 'Explore e teste as APIs disponíveis na plataforma SquadForge.')}
            />

            <Card className="p-4 shadow-sm border-none bg-white/50 backdrop-blur-sm sticky top-4 z-10">
                <form onSubmit={handleSearch} className="flex gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('apis:portal.searchPlaceholder', 'Buscar APIs por nome, sistema, descrição...')}
                            className="pl-10 h-11 border-gray-100 ring-offset-transparent focus:ring-primary/20"
                        />
                    </div>
                    <Button type="submit" loading={loading} size="lg" className="px-8 shadow-md hover:shadow-lg transition-all">
                        {t('common:search', 'Buscar')}
                    </Button>
                </form>
            </Card>

            <div className="space-y-4">
                {loading ? (
                    <div className="flex flex-col items-center justify-center p-20 space-y-4">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                        <p className="text-sm text-gray-400 font-medium">Carregando portal...</p>
                    </div>
                ) : groupedData.length > 0 ? (
                    groupedData
                        .filter(m => {
                            if (!search) return true;
                            const matchModule = m.name.toLowerCase().includes(search.toLowerCase());
                            const hasMatchingApis = m.apis.length > 0;
                            return matchModule || hasMatchingApis;
                        })
                        .map((module: any) => {
                            const isExpanded = expandedModules[module.name];
                            const moduleApis = module.apis;

                            return (
                                <div key={module.id} className="border-b border-gray-100 last:border-0 pb-2">
                                    <div
                                        className={`flex items-center justify-between p-4 cursor-pointer transition-all rounded-lg ${isExpanded ? 'bg-primary/5 text-primary' : 'hover:bg-gray-50 text-gray-700'
                                            }`}
                                        onClick={() => toggleModule(module.name)}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`p-2 rounded-md ${isExpanded ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
                                                <div className="w-5 h-5 flex items-center justify-center font-bold text-xs uppercase">
                                                    {module.name.charAt(0)}
                                                </div>
                                            </div>
                                            <div>
                                                <h2 className="text-xl font-bold tracking-tight">{module.name}</h2>
                                                <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                                                    {moduleApis.length} {moduleApis.length === 1 ? 'API' : 'APIs'} disponível(is)
                                                </p>
                                            </div>
                                        </div>
                                        <div className="transition-transform duration-300 transform" style={{ rotate: isExpanded ? '180deg' : '0deg' }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="mt-2 ml-14 space-y-2 animate-in slide-in-from-top-1 duration-200">
                                            {moduleApis.length > 0 ? (
                                                moduleApis.map((api: any) => (
                                                    <div
                                                        key={api.id}
                                                        className="group relative flex items-center bg-white border border-gray-100 rounded-lg p-3 hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer overflow-hidden"
                                                        onClick={() => navigate(`/apis/${api.id}`)}
                                                    >
                                                        {/* Color bar based on type */}
                                                        <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${api.type === 'interna' ? 'bg-blue-400' : 'bg-amber-400'
                                                            }`} />

                                                        <div className="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4 ml-2">
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2">
                                                                    <span className="font-bold text-gray-900 group-hover:text-primary transition-colors">
                                                                        {api.name}
                                                                    </span>
                                                                    <Badge variant={api.type === 'interna' ? 'info' : 'warning'} className="text-[9px] h-4 font-bold">
                                                                        {api.type}
                                                                    </Badge>
                                                                </div>
                                                                <p className="text-xs text-gray-500 line-clamp-1 italic">
                                                                    {api.description || t('apis:portal.noDescription', 'Módulo de integração sem descrição detalhada.')}
                                                                </p>
                                                            </div>

                                                            <div className="flex items-center gap-6">
                                                                <div className="hidden lg:flex flex-col items-end">
                                                                    <span className="text-[10px] text-gray-400 font-mono scale-90 origin-right">{api.baseUrl}</span>
                                                                    <span className="text-[10px] font-bold text-gray-300 uppercase">Versão {api.version}</span>
                                                                </div>
                                                                <Badge variant={api.status === 'ativa' ? 'success' : 'error'} className="h-6">
                                                                    <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${api.status === 'ativa' ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                                                                    {api.status}
                                                                </Badge>
                                                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                                    <Eye className="w-4 h-4 text-gray-400 group-hover:text-primary" />
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 border-2 border-dashed border-gray-100 rounded-lg text-center text-gray-400 text-xs italic">
                                                    {t('apis:portal.noApis', 'Nenhuma API disponível para este módulo.')}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                ) : (
                    <Card className="p-12 text-center text-gray-500 italic">
                        {t('apis:portal.empty', 'Nenhuma API encontrada.')}
                    </Card>
                )}
            </div>
        </div>
    );
};
