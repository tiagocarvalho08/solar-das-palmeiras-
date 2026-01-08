import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apisApi } from '../api/apisApi';
import {
    Input,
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

    // Unified grouping logic: Flat map all endpoints and group them by module base path
    const groupedData = modules.map(m => {
        // Find endpoints that start with /api/<module_key> OR belong to an API associated with this module
        // But the user strictly said /api/<modulo>/
        const prefix = `/api/${m.key}`;

        const moduleEndpoints = apis.reduce((acc: any[], api) => {
            const matchesByPath = api.endpoints?.filter((e: any) => {
                const path = e.path.toLowerCase();
                const p = prefix.toLowerCase();
                // Match strictly: either the path is exactly the prefix, or starts with prefix followed by /
                return path === p || path.startsWith(p + '/');
            }) || [];

            // Map endpoints to include their parent API ID for navigation
            return [...acc, ...matchesByPath.map((e: any) => ({ ...e, parentApiId: api.id }))];
        }, []);

        return {
            ...m,
            endpoints: moduleEndpoints
        };
    }).sort((a, b) => a.name.localeCompare(b.name));

    // Handle endpoints without a matching module prefix
    const allModuleEndpointIds = new Set(groupedData.flatMap(m => m.endpoints.map((e: any) => e.id)));
    const unmappedEndpoints = apis.reduce((acc: any[], api) => {
        const unmapped = api.endpoints?.filter((e: any) => !allModuleEndpointIds.has(e.id)) || [];
        return [...acc, ...unmapped.map((e: any) => ({ ...e, parentApiId: api.id }))];
    }, []);

    if (unmappedEndpoints.length > 0 && !search) {
        groupedData.push({
            id: 'unmapped',
            name: t('apis:portal.others', 'Outros Endpoints'),
            description: t('apis:portal.othersDesc', 'Serviços externos e utilitários'),
            endpoints: unmappedEndpoints
        } as any);
    }

    const getMethodColor = (method: string) => {
        const m = method.toUpperCase();
        if (m === 'POST') return 'bg-[#49cc90]';
        if (m === 'GET') return 'bg-[#61afff]';
        if (m === 'PUT') return 'bg-[#fca130]';
        if (m === 'DELETE') return 'bg-[#f93e3e]';
        if (m === 'PATCH') return 'bg-[#50e3c2]';
        return 'bg-gray-500';
    };

    const getMethodHex = (method: string) => {
        const m = method.toUpperCase();
        if (m === 'POST') return '#49cc90';
        if (m === 'GET') return '#61afff';
        if (m === 'PUT') return '#fca130';
        if (m === 'DELETE') return '#f93e3e';
        if (m === 'PATCH') return '#50e3c2';
        return '#6b7280';
    };

    return (
        <div className="p-6 space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-20">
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
                            placeholder={t('apis:portal.searchPlaceholder', 'Buscar por path, módulo ou descrição...')}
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
                            const hasMatchingEndpoints = m.endpoints.some((e: any) =>
                                e.path.toLowerCase().includes(search.toLowerCase()) ||
                                e.description?.toLowerCase().includes(search.toLowerCase())
                            );
                            return matchModule || hasMatchingEndpoints;
                        })
                        .map((module: any) => {
                            const isExpanded = expandedModules[module.name];
                            const moduleEndpoints = module.endpoints;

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
                                                    {moduleEndpoints.length} {moduleEndpoints.length === 1 ? 'Endpoint' : 'Endpoints'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="transition-transform duration-300 transform" style={{ rotate: isExpanded ? '180deg' : '0deg' }}>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="mt-2 ml-14 space-y-2 animate-in slide-in-from-top-1 duration-200">
                                            {moduleEndpoints.length > 0 ? (
                                                moduleEndpoints.map((endpoint: any) => (
                                                    <div
                                                        key={endpoint.id}
                                                        className={`group flex items-center bg-[#1b1b1b] border-l-4 border-transparent hover:border-gray-600 transition-all cursor-pointer overflow-hidden rounded-md shadow-sm`}
                                                        style={{ borderLeftColor: getMethodHex(endpoint.method) }}
                                                        onClick={() => navigate(`/apis/${endpoint.parentApiId}`)}
                                                    >
                                                        {/* Method Badge */}
                                                        <div className={`${getMethodColor(endpoint.method)} w-20 flex items-center justify-center h-10 shrink-0`}>
                                                            <span className="text-white text-[11px] font-black uppercase tracking-wider">
                                                                {endpoint.method}
                                                            </span>
                                                        </div>

                                                        {/* Path Content */}
                                                        <div className="flex-1 flex items-center justify-between px-4 h-10">
                                                            <div className="flex items-center gap-3 overflow-hidden">
                                                                <span className="text-gray-200 font-mono text-sm tracking-tight truncate">
                                                                    {endpoint.path}
                                                                </span>
                                                                {endpoint.description && (
                                                                    <span className="text-gray-500 text-xs hidden md:inline truncate italic opacity-60">
                                                                        — {endpoint.description}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <Eye className="w-3.5 h-3.5 text-gray-400" />
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-4 border-2 border-dashed border-gray-100 rounded-lg text-center text-gray-400 text-xs italic">
                                                    {t('apis:portal.noApis', 'Nenhum endpoint disponível para este módulo.')}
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
