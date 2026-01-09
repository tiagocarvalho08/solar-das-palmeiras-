import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apisApi } from '../api/apisApi';
import {
    PageHeader,
    Card,
    Badge,
    Button,
    Tabs,
    Section
} from '../../../core/ui';
import {
    ArrowLeft,
    Globe,
    Shield,
    Clock,
    Terminal
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ApiClient } from './ApiClient';

export const ApiDetails: React.FC = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [api, setApi] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('docs');

    useEffect(() => {
        if (id) {
            apisApi.findOne(id)
                .then(setApi)
                .catch(err => console.error(err))
                .finally(() => setLoading(false));
        }
    }, [id]);

    if (loading) return <div className="p-10 text-center">Carregando...</div>;
    if (!api) return <div className="p-10 text-center text-red-500">API não encontrada.</div>;

    return (
        <div className="p-6 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => navigate('/apis')}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> {t('common:back', 'Voltar')}
                </Button>
            </div>

            <PageHeader
                title={api.name}
                subtitle={api.description}
                action={
                    <div className="flex gap-2">
                        <Badge variant={api.status === 'ativa' ? 'success' : 'error'}>{api.status}</Badge>
                        <Badge variant="neutral">{api.version}</Badge>
                    </div>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="p-4 space-y-4 col-span-1">
                    <Section title={t('apis:details.info', 'Informações Gerais')}>
                        <div className="space-y-3 pt-2">
                            <InfoItem icon={<Globe className="w-4 h-4" />} label="Sistema" value={api.system} />
                            <InfoItem icon={<Shield className="w-4 h-4" />} label="Domínio" value={api.businessDomain} />
                            <InfoItem icon={<Terminal className="w-4 h-4" />} label="Tipo" value={api.type} />
                            <InfoItem icon={<Clock className="w-4 h-4" />} label="Ambiente" value={api.environment} />
                            <div className="pt-2">
                                <span className="text-xs text-gray-400 block mb-1">Base URL</span>
                                <code className="text-xs break-all bg-gray-50 p-2 rounded block border">{api.baseUrl}</code>
                            </div>
                        </div>
                    </Section>
                </Card>

                <div className="md:col-span-3 space-y-6">
                    <Tabs
                        activeTab={activeTab}
                        onChange={setActiveTab}
                        tabs={[
                            { id: 'docs', label: t('apis:details.tabs.docs', 'Documentação') },
                            { id: 'try', label: t('apis:details.tabs.try', 'Testar Online') }
                        ]}
                    />

                    {activeTab === 'docs' ? (
                        <div className="space-y-4">
                            {api.endpoints?.map((endpoint: any) => (
                                <EndpointCard key={endpoint.id} endpoint={endpoint} />
                            ))}
                            {(!api.endpoints || api.endpoints.length === 0) && (
                                <p className="text-gray-500 text-center py-10">Nenhum endpoint registrado para esta API.</p>
                            )}
                        </div>
                    ) : (
                        <ApiClient api={api} />
                    )}
                </div>
            </div>
        </div>
    );
};

const InfoItem = ({ icon, label, value }: any) => (
    <div className="flex items-center gap-2 text-sm">
        <span className="text-primary-light">{icon}</span>
        <span className="text-gray-500">{label}:</span>
        <span className="font-medium">{value || 'N/A'}</span>
    </div>
);

const EndpointCard = ({ endpoint }: any) => {
    const getMethodColor = (method: string) => {
        switch (method.toUpperCase()) {
            case 'GET': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'POST': return 'bg-green-100 text-green-700 border-green-200';
            case 'PUT': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'DELETE': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700 border-gray-200';
        }
    };

    return (
        <Card className="overflow-hidden border-l-4 border-l-primary">
            <div className="p-4 bg-gray-50/50 flex items-center justify-between border-b">
                <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold border ${getMethodColor(endpoint.method)}`}>
                        {endpoint.method}
                    </span>
                    <code className="text-sm font-semibold">{endpoint.path}</code>
                </div>
                <span className="text-sm text-gray-500">{endpoint.description}</span>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                    <SubSection title="Parâmetros">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="p-2">Nome</th>
                                    <th className="p-2">Tipo</th>
                                    <th className="p-2">Obrigatório</th>
                                </tr>
                            </thead>
                            <tbody>
                                {endpoint.parameters?.map((p: any) => (
                                    <tr key={p.id} className="border-t">
                                        <td className="p-2 font-medium">{p.name}</td>
                                        <td className="p-2 text-gray-500">{p.source}</td>
                                        <td className="p-2">{p.required ? 'Sim' : 'Não'}</td>
                                    </tr>
                                ))}
                                {(!endpoint.parameters || endpoint.parameters.length === 0) && (
                                    <tr><td colSpan={3} className="p-2 text-gray-400 italic">Nenhum parâmetro.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </SubSection>

                    {endpoint.requestPayloadSchema && (
                        <SubSection title="Request Payload">
                            <pre className="text-[10px] bg-gray-900 text-green-400 p-2 rounded overflow-x-auto max-h-40">
                                {endpoint.requestPayloadSchema}
                            </pre>
                        </SubSection>
                    )}
                </div>

                <div className="space-y-4">
                    <SubSection title="Respostas">
                        <div className="space-y-2">
                            {endpoint.responses?.map((r: any) => (
                                <div key={r.id} className="flex items-start gap-2 text-xs border p-2 rounded">
                                    <Badge variant={r.statusCode < 300 ? 'success' : 'error'} className="mt-0.5">
                                        {r.statusCode}
                                    </Badge>
                                    <div>
                                        <div className="font-semibold">{r.description}</div>
                                        {r.bodyExample && <code className="text-[10px] text-gray-400 block mt-1">Exemplo disponível</code>}
                                    </div>
                                </div>
                            ))}
                            {(!endpoint.responses || endpoint.responses.length === 0) && (
                                <p className="text-gray-400 italic text-xs">Nenhuma resposta definida.</p>
                            )}
                        </div>
                    </SubSection>
                </div>
            </div>
        </Card>
    );
};

const SubSection = ({ title, children }: any) => (
    <div>
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h4>
        {children}
    </div>
);
