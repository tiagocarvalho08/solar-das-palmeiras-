import React, { useState } from 'react';
import {
    Card,
    Button,
    Input,
    Badge,
    AsyncSelect,
    TextArea,
    Section
} from '../../../core/ui';
import { Send, AlertCircle, Clock } from 'lucide-react';
import { apisApi } from '../api/apisApi';
import { customizationApi } from '../../customization/api/customizationApi';
import { useTranslation } from 'react-i18next';

interface ApiClientProps {
    api: any;
}

export const ApiClient: React.FC<ApiClientProps> = ({ api }) => {
    const { t } = useTranslation();
    const [selectedEndpointId, setSelectedEndpointId] = useState('');
    const [values, setValues] = useState<{ parameters: any, headers: any, body: string }>({
        parameters: {},
        headers: {},
        body: '{}'
    });
    const [response, setResponse] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState<any>(null);

    React.useEffect(() => {
        const loadSettings = async () => {
            try {
                const data = await customizationApi.getSettings();
                setSettings(data);
            } catch (e) {
                console.error('Failed to load settings', e);
            }
        };
        loadSettings();
    }, []);

    const selectedEndpoint = api.endpoints?.find((e: any) => e.id === selectedEndpointId);

    const handleExecute = async () => {
        if (!selectedEndpoint) return;
        setLoading(true);
        setResponse(null);
        try {
            let bodyObj = {};
            try { bodyObj = JSON.parse(values.body); } catch (e) { /* ignore */ }

            const result = await apisApi.test(api.id, selectedEndpoint.id, {
                parameters: values.parameters,
                headers: values.headers,
                body: bodyObj
            });
            setResponse(result);
        } catch (error: any) {
            setResponse({
                status: error.response?.status || 500,
                data: error.response?.data || { message: error.message },
                error: true
            });
        } finally {
            setLoading(false);
        }
    };

    const isApiDisabled = api.status !== 'ativa';

    // Or if list empty/null (not configured), allow all?
    // Current logic: If settings loaded & has list, check.
    // If settings not loaded (null), false (safe).
    // If settings loaded but list empty/null -> false (safe).
    // This enforces explicit config.


    // Actually, simple logic:
    // If settings.allowedApiTestEnvironments is defined and has length -> check.
    // Else -> Block? The user said "habilited only in selected environments".
    // This implies if none selected, none enabled.
    // So default false.

    const isExecutionAllowed = !isApiDisabled &&
        (settings?.allowedApiTestEnvironments?.includes(api.environment));

    return (
        <div className="space-y-6">
            <Card className="p-4 space-y-4">
                <div className="flex flex-col gap-2">
                    <label className="text-sm font-semibold">{t('apis:client.selectEndpoint', 'Selecionar Endpoint')}</label>
                    <AsyncSelect
                        value={selectedEndpoint || null}
                        onChange={(endpoint: any) => {
                            if (!endpoint) {
                                setSelectedEndpointId('');
                                return;
                            }

                            const val = endpoint.id;
                            setSelectedEndpointId(val);

                            // Reset values
                            const initialParams: any = {};
                            endpoint?.parameters?.forEach((p: any) => initialParams[p.name] = p.example || '');
                            const initialHeaders: any = {};
                            endpoint?.headers?.forEach((h: any) => initialHeaders[h.name] = h.example || '');

                            setValues({
                                parameters: initialParams,
                                headers: initialHeaders,
                                body: endpoint?.requestExample || '{}'
                            });
                        }}
                        loadOptions={async (query: string) => {
                            const endpoints = api.endpoints || [];
                            if (!query) return endpoints;
                            return endpoints.filter((e: any) =>
                                e.path.toLowerCase().includes(query.toLowerCase()) ||
                                e.method.toLowerCase().includes(query.toLowerCase())
                            );
                        }}
                        getOptionLabel={(e: any) => `${e.method} ${e.path}`}
                        getOptionValue={(e: any) => e.id}
                        renderOption={(e: any) => (
                            <div className="flex items-center gap-3 py-1">
                                <Badge variant={
                                    e.method === 'GET' ? 'info' :
                                        e.method === 'POST' ? 'success' :
                                            e.method === 'DELETE' ? 'error' : 'warning'
                                } className="w-16 justify-center">
                                    {e.method}
                                </Badge>
                                <span className="font-mono text-xs truncate">{e.path}</span>
                            </div>
                        )}
                        placeholder={t('apis:client.endpointPlaceholder', 'Busque por método ou rota...')}
                    />
                </div>

                {selectedEndpoint && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-2">
                        <div className="space-y-4">
                            {selectedEndpoint.parameters?.length > 0 && (
                                <Section title={t('apis:client.parameters', 'Parâmetros')}>
                                    <div className="space-y-2 pt-2">
                                        {selectedEndpoint.parameters.map((p: any) => (
                                            <div key={p.id} className="flex flex-col gap-1">
                                                <label className="text-xs text-gray-400">{p.name} ({p.source})</label>
                                                <Input
                                                    value={values.parameters[p.name] || ''}
                                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setValues(prev => ({
                                                        ...prev,
                                                        parameters: { ...prev.parameters, [p.name]: e.target.value }
                                                    }))}
                                                    placeholder={p.description}
                                                    required={p.required}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </Section>
                            )}

                            {selectedEndpoint.headers?.length > 0 && (
                                <Section title={t('apis:client.headers', 'Headers')}>
                                    <div className="space-y-2 pt-2">
                                        {selectedEndpoint.headers.map((h: any) => (
                                            <div key={h.id} className="flex flex-col gap-1">
                                                <label className="text-xs text-gray-400">{h.name}</label>
                                                <Input
                                                    value={values.headers[h.name] || ''}
                                                    onChange={(e) => setValues(prev => ({
                                                        ...prev,
                                                        headers: { ...prev.headers, [h.name]: e.target.value }
                                                    }))}
                                                    placeholder={h.description}
                                                    required={h.required}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </Section>
                            )}

                            {['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method.toUpperCase()) && (
                                <Section title={t('apis:client.body', 'Request Body (JSON)')}>
                                    <div className="pt-2">
                                        <TextArea
                                            value={values.body}
                                            onChange={(e) => setValues(prev => ({ ...prev, body: e.target.value }))}
                                            rows={6}
                                            className="font-mono text-xs"
                                        />
                                    </div>
                                </Section>
                            )}

                            <Button
                                className="w-full"
                                size="lg"
                                onClick={handleExecute}
                                loading={loading}
                                disabled={!isExecutionAllowed}
                            >
                                <Send className="w-4 h-4 mr-2" />
                                {isApiDisabled
                                    ? t('apis:client.disabled', 'API Desativada')
                                    : !isExecutionAllowed
                                        ? t('apis:client.envDisabled', 'Teste não permitido neste ambiente')
                                        : t('apis:client.execute', 'Executar Chamada')}
                            </Button>

                            {isApiDisabled && (
                                <p className="text-xs text-red-500 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    Esta API está desativada no momento.
                                </p>
                            )}

                            {!isApiDisabled && !isExecutionAllowed && (
                                <p className="text-xs text-orange-500 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    Execução permitida apenas em: {(settings?.allowedApiTestEnvironments || []).join(', ')} (Atual: {api.environment}).
                                </p>
                            )}
                        </div>

                        <div className="space-y-4">
                            <Section title={t('apis:client.response', 'Resposta')}>
                                {response ? (
                                    <div className="space-y-4 pt-2">
                                        <div className="flex items-center justify-between">
                                            <Badge variant={response.status < 300 ? 'success' : 'error'}>
                                                Status: {response.status}
                                            </Badge>
                                            {response.duration && (
                                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" /> {response.duration}ms
                                                </span>
                                            )}
                                        </div>

                                        <div>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase">Headers</span>
                                            <pre className="text-[10px] bg-gray-50 p-2 rounded border mt-1 overflow-x-auto max-h-32">
                                                {JSON.stringify(response.headers, null, 2)}
                                            </pre>
                                        </div>

                                        <div>
                                            <span className="text-[10px] font-bold text-gray-400 uppercase">Body</span>
                                            <pre className="text-xs bg-gray-900 text-green-400 p-4 rounded mt-1 overflow-x-auto max-h-96">
                                                {JSON.stringify(response.data, null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="h-64 border-2 border-dashed rounded-lg flex items-center justify-center text-gray-400 italic text-sm">
                                        {loading ? t('apis:client.executing', 'Executando...') : t('apis:client.awaiting', 'Aguardando execução...')}
                                    </div>
                                )}
                            </Section>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
};
