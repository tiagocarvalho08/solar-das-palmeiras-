import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { Section, PageHeader, Card, Button, DataTable, SortableDataTable, Modal, Input, TextArea, Checkbox, ConfirmDialog, Select, Badge } from '../../../core/ui';
import { Toggle } from '../../../core/ui/Toggle';
import { apiClient } from '../../../core/api/apiClient';
import { Edit2, Trash2 } from 'lucide-react';

interface StepDefinition {
    id?: string;
    title: string;
    key: string;
    executor_class: string;
    manual_md?: string;
    is_generic: boolean;
    order: number;
    is_active: boolean;
}

interface WorkflowExecution {
    id: string;
    title: string;
    status: string;
    step_executions: {
        id: string;
        status: string;
        step_id: string;
        step: { id: string; title: string };
        output_data?: any;
    }[];
}

const EMPTY_STEP: StepDefinition = {
    title: '',
    key: '',
    executor_class: 'GenericStep',
    manual_md: '',
    is_generic: true,
    order: 0,
    is_active: true,
};

// SortableStepRow removido em favor do SortableDataTable do DS

const AdminStepsPage: React.FC = () => {
    const { t } = useTranslation();
    const { tab } = useParams<{ tab?: string }>();
    const navigate = useNavigate();
    const activeTab = tab === 'execution' ? 'execution' : tab === 'config' ? 'config' : 'definitions';
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [steps, setSteps] = useState<StepDefinition[]>([]);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [stepToDelete, setStepToDelete] = useState<StepDefinition | null>(null);
    const [activeWorkflows, setActiveWorkflows] = useState<WorkflowExecution[]>([]);
    const [saving, setSaving] = useState(false);
    const [editingStep, setEditingStep] = useState<StepDefinition>(EMPTY_STEP);
    const [prompts, setPrompts] = useState<{ filename: string; name: string }[]>([]);

    // Modal de intervenção Pro
    const [isInterveneOpen, setIsInterveneOpen] = useState(false);
    const [interveneTarget, setInterveneTarget] = useState<{ executionId: string; stepTitle: string; workflowTitle: string; workflowId: string; status: string } | null>(null);
    const [interveneResponse, setInterveneResponse] = useState('');
    const [intervening, setIntervening] = useState(false);
    const [selectedInterveneType, setSelectedInterveneType] = useState<'text' | 'question' | 'list' | 'plan' | 'prototype' | 'link'>('text');
    const [interveneWorkflowData, setInterveneWorkflowData] = useState<any>(null);
    const [pendingArtifacts, setPendingArtifacts] = useState<Array<{ type: string; content: string }>>([]);
    const [isReadOnly, setIsReadOnly] = useState(false);
    const [nextStepId, setNextStepId] = useState<string>('');

    // Configuração GitHub
    const [githubConfig, setGithubConfig] = useState({
        url: '',
        base_branch: 'sandbox',
        username: 'oauth2',
        token: '',
        author_name: 'Dumont AI Worker',
        author_email: 'worker@dumont.ai'
    });
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState<{ success: boolean; message?: string } | null>(null);

    const loadSteps = useCallback(async () => {
        try {
            const res = await apiClient.get('/dumont/admin/steps');
            setSteps(res.data);
        } catch (error) {
            console.error('Failed to load steps', error);
        } finally {
        }
    }, []);

    const loadPrompts = useCallback(async () => {
        try {
            const res = await apiClient.get('/dumont/admin/prompts');
            setPrompts(res.data);
        } catch (error) {
            console.error('Failed to load prompts', error);
        }
    }, []);

    const loadActiveWorkflows = useCallback(async () => {
        try {
            const res = await apiClient.get('/dumont/admin/workflows/active');
            setActiveWorkflows(res.data);
        } catch (error) {
            console.error('Failed to load active workflows', error);
        }
    }, []);

    const loadGithubConfig = useCallback(async () => {
        try {
            const res = await apiClient.get('/dumont/admin/config/github');
            if (res.data.id) {
                setGithubConfig(res.data);
            }
        } catch (error) {
            console.error('Failed to load GitHub config', error);
        }
    }, []);

    useEffect(() => {
        loadSteps();
        loadActiveWorkflows();
        loadPrompts();
        if (activeTab === 'config') {
            loadGithubConfig();
        }
    }, [loadSteps, loadActiveWorkflows, loadPrompts, loadGithubConfig, activeTab]);

    const handleOpenNew = () => {
        setEditingStep(EMPTY_STEP);
        setIsModalOpen(true);
    };

    const handleOpenEdit = (step: StepDefinition) => {
        setEditingStep(step);
        setIsModalOpen(true);
    };

    const handleOpenDelete = (step: StepDefinition) => {
        setStepToDelete(step);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!stepToDelete?.id) return;
        
        try {
            await apiClient.delete(`/dumont/admin/steps/${stepToDelete.id}`);
            setIsDeleteDialogOpen(false);
            setStepToDelete(null);
            loadSteps();
        } catch (error) {
            console.error('Failed to delete step', error);
            alert('Erro ao excluir step');
        }
    };



    const handleReorder = async (newSteps: StepDefinition[]) => {
        setSteps(newSteps);
        try {
            await apiClient.post('/dumont/admin/steps/reorder', { 
                ids: newSteps.map(s => s.id) 
            });
        } catch (error) {
            console.error('Failed to save reorder', error);
            alert('Erro ao salvar nova ordem');
            loadSteps(); // Reverter
        }
    };

    const handleToggleActive = async (step: StepDefinition, newActiveState: boolean) => {
        try {
            await apiClient.put(`/dumont/admin/steps/${step.id}`, { ...step, is_active: newActiveState });
            setSteps(prev => prev.map(s => s.id === step.id ? { ...s, is_active: newActiveState } : s));
        } catch (error) {
            console.error('Failed to toggle step active status', error);
            alert('Erro ao alterar status do step');
        }
    };

    const handleSave = async () => {
        if (!editingStep.title.trim() || !editingStep.key.trim()) return;

        setSaving(true);
        try {
            const isEdit = !!editingStep.id;
            let finalStep = { ...editingStep };
            if (finalStep.executor_class === 'AIStep' && !finalStep.manual_md && prompts.length > 0) {
                finalStep.manual_md = prompts[0].filename;
            }

            if (isEdit) {
                await apiClient.put(`/dumont/admin/steps/${editingStep.id}`, finalStep);
            } else {
                await apiClient.post('/dumont/admin/steps', {
                    ...finalStep,
                    order: steps.length * 10
                });
            }

            setIsModalOpen(false);
            setEditingStep(EMPTY_STEP);
            loadSteps();
        } catch (error) {
            console.error('Failed to save step', error);
            alert('Erro ao salvar step. Verifique se a chave é única.');
        } finally {
            setSaving(false);
        }
    };

    const handleOpenIntervene = async (workflow: WorkflowExecution, readOnly = false) => {
        try {
            const res = await apiClient.get(`/dumont/admin/workflows/${workflow.id}`);
            setInterveneWorkflowData(res.data);
            setIsReadOnly(readOnly);

            const activeExec = workflow.step_executions?.find(e => e.status === 'RUNNING' || e.status === 'PENDING' || e.status === 'SUSPENDED');
            setInterveneTarget({
                executionId: activeExec?.id || '',
                stepTitle: activeExec?.step?.title || (workflow.status === 'COMPLETED' ? 'Finalizado' : 'N/A'),
                workflowTitle: workflow.title,
                workflowId: workflow.id,
                status: workflow.status
            });
            setNextStepId('');
            setInterveneResponse('');
            setSelectedInterveneType('text');
            setPendingArtifacts([]);
            setIsInterveneOpen(true);
        } catch (error) {
            console.error('Failed to load workflow details', error);
        }
    };

    const handleReset = async (workflowId: string) => {
        if (!window.confirm('Deseja realmente parar este workflow?')) return;
        try {
            await apiClient.post(`/dumont/admin/workflows/${workflowId}/reset`);
            loadActiveWorkflows();
        } catch (error) {
            console.error('Failed to stop workflow', error);
            alert('Erro ao parar workflow');
        }
    };

    const handleSoftDelete = async (workflowId: string) => {
        if (!window.confirm('Deseja realmente excluir este atendimento? (Esta ação é irreversível na visão do administrador)')) return;
        try {
            await apiClient.delete(`/dumont/admin/workflows/${workflowId}`);
            loadActiveWorkflows();
        } catch (error) {
            console.error('Failed to delete workflow', error);
            alert('Erro ao excluir workflow');
        }
    };

    const handleAddArtifact = () => {
        if (!interveneResponse.trim()) return;
        setPendingArtifacts(prev => [...prev, { type: selectedInterveneType, content: interveneResponse }]);
        setInterveneResponse('');
    };

    const handleRemoveArtifact = (index: number) => {
        setPendingArtifacts(prev => prev.filter((_, i) => i !== index));
    };

    const handleIntervene = async (stayInStep = false) => {
        const finalArtifacts = [...pendingArtifacts];
        if (interveneResponse.trim()) {
            finalArtifacts.push({ type: selectedInterveneType, content: interveneResponse });
        }

        if (finalArtifacts.length === 0 && !nextStepId) return;
 
        setIntervening(true);
        try {
            // Se houver uma execução ativa, fazemos o intervene normal
            if (interveneTarget?.executionId && interveneTarget.status !== 'COMPLETED') {
                await apiClient.post(`/dumont/admin/intervene/${interveneTarget.executionId}`, {
                    artifacts: finalArtifacts,
                    stayInStep,
                    nextStepId: nextStepId || undefined
                });
            } 
            // Caso contrário (workflow finalizado ou sem execução), fazemos apenas o jump (e gravamos mensagens se houver)
            else if (interveneTarget?.workflowId) {
                // Se houver mensagens, gravamos via um endpoint genérico ou múltiplas chamadas (aqui simplificado para o jump carregar o contexto)
                // O jump já limpa o status COMPLETED e inicia o stepId
                await apiClient.post(`/dumont/admin/workflows/${interveneTarget.workflowId}/jump`, {
                    stepId: nextStepId || steps[0]?.id // Se não escolheu nada, vai pro primeiro
                });
            }
 
            if (!stayInStep) {
                setIsInterveneOpen(false);
                setInterveneTarget(null);
                setInterveneResponse('');
                setNextStepId('');
                setPendingArtifacts([]);
            } else {
                // Se ficar, apenas limpa o campo e recarrega para mostrar a nova mensagem no histórico do modal
                setInterveneResponse('');
                setPendingArtifacts([]);
                if (interveneWorkflowData?.id) {
                    const res = await apiClient.get(`/dumont/admin/workflows/${interveneWorkflowData.id}`);
                    setInterveneWorkflowData(res.data);
                }
            }
            loadActiveWorkflows();
        } catch (error) {
            console.error('Failed to intervene', error);
            alert('Erro ao gravar intervenção');
        } finally {
            setIntervening(false);
        }
    };

    const handleTestGithub = async () => {
        if (!githubConfig.token) return;
        setIsTesting(true);
        setTestResult(null);
        try {
            const res = await apiClient.post('/dumont/admin/config/github/test', { token: githubConfig.token });
            setTestResult({ success: res.data.success, message: res.data.success ? `Conectado como ${res.data.user}` : res.data.message });
        } catch (error) {
            setTestResult({ success: false, message: 'Erro ao conectar com a API do GitHub' });
        } finally {
            setIsTesting(false);
        }
    };

    const handleSaveGithub = async () => {
        setSaving(true);
        try {
            await apiClient.post('/dumont/admin/config/github', githubConfig);
            alert('Configurações salvas com sucesso');
        } catch (error) {
            alert('Erro ao salvar as configurações');
        } finally {
            setSaving(false);
        }
    };


    const getCurrentStep = (wf: WorkflowExecution) => {
        const active = wf.step_executions?.find(e => e.status === 'RUNNING' || e.status === 'PENDING');
        return active?.step?.title || '-';
    };

    return (
        <Section title={t('dumont:admin_page_title')}>
            <PageHeader 
                title={t('dumont:admin_page_title')} 
                subtitle={t('dumont:admin_page_subtitle')}
                action={<Button onClick={handleOpenNew}>{t('dumont:add_step')}</Button>}
            />

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <div 
                    onClick={() => navigate('/admin/dumont/definitions')}
                    style={{ 
                        padding: '0.75rem 1rem', 
                        cursor: 'pointer', 
                        borderBottom: activeTab === 'definitions' ? '2px solid var(--primary)' : 'none',
                        fontWeight: activeTab === 'definitions' ? 600 : 400
                    }}
                >
                    {t('dumont:definitions_tab')}
                </div>
                <div 
                    onClick={() => navigate('/admin/dumont/execution')}
                    style={{ 
                        padding: '0.75rem 1rem', 
                        cursor: 'pointer', 
                        borderBottom: activeTab === 'execution' ? '2px solid var(--primary)' : 'none',
                        fontWeight: activeTab === 'execution' ? 600 : 400
                    }}
                >
                    {t('dumont:execution_tab')}
                </div>
                <div 
                    onClick={() => navigate('/admin/dumont/config')}
                    style={{ 
                        padding: '0.75rem 1rem', 
                        cursor: 'pointer', 
                        borderBottom: activeTab === 'config' ? '2px solid var(--primary)' : 'none',
                        fontWeight: activeTab === 'config' ? 600 : 400
                    }}
                >
                    Configurações
                </div>
            </div>

            {activeTab === 'definitions' ? (
                <Card padding="none">
                    <SortableDataTable 
                        data={steps}
                        keyExtractor={(s) => s.id!}
                        onReorder={handleReorder}
                        columns={[
                            { 
                                header: 'Step / Chave', 
                                cell: (s) => (
                                    <div className={!s.is_active ? 'opacity-60 grayscale' : ''}>
                                        <div className="font-bold flex items-center gap-2">
                                            {s.title}
                                            {!s.is_active && <span className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border uppercase">Inativo</span>}
                                        </div>
                                        <div className="text-[10px] opacity-60 font-mono">{s.key}</div>
                                    </div>
                                )
                            },
                            { header: 'Executor', cell: (s) => <span className="text-xs">{s.executor_class}</span> },
                            { 
                                header: 'Manual (Instruções)', 
                                cell: (s) => (
                                    <div className="text-xs italic text-slate-400 truncate max-w-[250px]" title={s.manual_md}>
                                        {s.manual_md || '-'}
                                    </div>
                                )
                            },
                            { 
                                header: 'Tipo', 
                                cell: (s) => (
                                    <Badge variant={s.is_generic ? 'neutral' : 'info'}>
                                        {s.is_generic ? 'Generic' : 'Custom'}
                                    </Badge>
                                )
                            },
                            { 
                                header: 'Status', 
                                cell: (s) => (
                                    <div onClick={(e) => e.stopPropagation()}>
                                        <Toggle 
                                            checked={s.is_active} 
                                            onChange={(checked) => handleToggleActive(s, checked)} 
                                        />
                                    </div>
                                )
                            },
                            { 
                                header: 'Ações', 
                                cell: (s) => (
                                    <div className="flex gap-1 justify-end">
                                        <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(s)}>
                                            <Edit2 size={14} />
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleOpenDelete(s)} style={{ color: 'var(--danger)' }}>
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                )
                            }
                        ]}
                    />
                </Card>
            ) : activeTab === 'execution' ? (
                <Card>
                    <DataTable 
                        columns={[
                            { header: t('dumont:title'), cell: (row: any) => (
                                <div style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.title}>
                                    {row.title || row.id.substring(0, 8)}
                                </div>
                            )},
                            { header: t('dumont:current_step'), cell: (row: any) => (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    {getCurrentStep(row)}
                                </div>
                            )},
                            { header: t('core:status'), cell: (row: any) => {
                                const colors: Record<string, string> = {
                                    RUNNING: 'color: #f59e0b; background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.3)',
                                    COMPLETED: 'color: #10b981; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3)',
                                    CANCELLED: 'color: #ef4444; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3)',
                                    FAILED: 'color: #ef4444; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3)',
                                };
                                return (
                                    <span style={{ 
                                        padding: '0.15rem 0.5rem', 
                                        borderRadius: '4px', 
                                        fontSize: '0.65rem', 
                                        fontWeight: 700, 
                                        textTransform: 'uppercase' as const,
                                        ...Object.fromEntries((colors[row.status] || colors.RUNNING).split(';').map((s: string) => { const [k, v] = s.split(':').map((x: string) => x.trim()); return [k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()), v]; }))
                                    }}>
                                        {row.status}
                                    </span>
                                );
                            }},
                            { header: 'Criação', cell: (row: any) => (
                                <div style={{ fontSize: '0.7rem', lineHeight: '1.2', color: 'var(--text-muted)' }}>
                                    <div>{new Date(row.created_at).toLocaleDateString()}</div>
                                    <div>{new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                </div>
                            )},
                            { 
                                header: t('core:actions'), 
                                cell: (row: any) => {
                                    const isRunning = row.status === 'RUNNING';
                                    return (
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            {(isRunning || row.status === 'COMPLETED') && (
                                                <>
                                                    <Button 
                                                        variant="primary" 
                                                        onClick={() => handleOpenIntervene(row)}
                                                    >
                                                       {t('dumont:intervene')}
                                                    </Button>
                                                    <Button 
                                                        variant="danger" 
                                                        onClick={() => handleReset(row.id)}
                                                    >
                                                        Stop
                                                    </Button>
                                                </>
                                            )}
                                            <Button 
                                                variant="ghost" 
                                                onClick={() => handleOpenIntervene(row, true)}
                                            >
                                                View
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                onClick={() => handleSoftDelete(row.id)}
                                                style={{ color: 'var(--danger)' }}
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    );
                                }
                            }
                        ]}
                        data={activeWorkflows} 
                        keyExtractor={(item: any) => item.id}
                        emptyMessage={t('dumont:no_active_workflows')}
                    />
                </Card>
            ) : (
                <Card title="Credenciais do GitHub">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '800px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <Input 
                                label="URL do Repositório" 
                                placeholder="https://github.com/usuario/repo.git"
                                value={githubConfig.url}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, url: e.target.value }))}
                            />
                            <Input 
                                label="Branch Base" 
                                placeholder="sandbox"
                                value={githubConfig.base_branch}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, base_branch: e.target.value }))}
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem' }}>
                            <Input 
                                label="Usuário Git" 
                                value={githubConfig.username}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, username: e.target.value }))}
                            />
                            <Input 
                                label="GitHub Token (PAT)" 
                                type="password"
                                placeholder="ghp_..."
                                value={githubConfig.token}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, token: e.target.value }))}
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <Input 
                                label="Nome do Autor (Commits)" 
                                value={githubConfig.author_name}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, author_name: e.target.value }))}
                            />
                            <Input 
                                label="Email do Autor (Commits)" 
                                value={githubConfig.author_email}
                                onChange={(e: any) => setGithubConfig(prev => ({ ...prev, author_email: e.target.value }))}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1rem' }}>
                            <Button variant="secondary" onClick={handleTestGithub} loading={isTesting}>
                                Testar Conexão
                            </Button>
                            <Button variant="primary" onClick={handleSaveGithub} disabled={saving}>
                                Salvar Configurações
                            </Button>
                            
                            {testResult && (
                                <div style={{ 
                                    fontSize: '0.875rem', 
                                    color: testResult.success ? '#10b981' : '#ef4444',
                                    fontWeight: 500 
                                }}>
                                    {testResult.success ? '✅ ' : '❌ '} {testResult.message}
                                </div>
                            )}
                        </div>
                    </div>
                </Card>
            )}

            {/* Modal para criar/editar Step */}
            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={t('dumont:step_definition')}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <Input 
                            label={t('dumont:title')} 
                            placeholder="Ex: Criando Protótipos"
                            value={editingStep.title}
                            onChange={(e: any) => {
                                const val = e.target.value;
                                setEditingStep(prev => ({ 
                                    ...prev, 
                                    title: val,
                                    // Sugerir chave se estiver criando e título mudar
                                    key: prev.id ? prev.key : val.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '_').replace(/[^\w]/g, '')
                                }))
                            }}
                        />
                        <Input 
                            label="Chave Única" 
                            placeholder="ex: criando_prototipos"
                            value={editingStep.key}
                            onChange={(e: any) => setEditingStep(prev => ({ ...prev, key: e.target.value }))}
                        />
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                                {t('dumont:executor_class')}
                            </label>
                            <Select 
                                options={[
                                    { value: 'GenericStep', label: 'GenericStep' },
                                    { value: 'AIStep', label: 'AIStep' }
                                ]}
                                value={editingStep.executor_class || 'GenericStep'}
                                onChange={(e: any) => setEditingStep(prev => ({ ...prev, executor_class: e.target.value }))}
                            />
                        </div>
                        <div style={{ alignSelf: 'center', marginTop: '1.5rem' }}>
                            <Toggle 
                                label="Ativo"
                                checked={editingStep.is_active}
                                onChange={(checked: boolean) => setEditingStep(prev => ({ ...prev, is_active: checked }))}
                            />
                        </div>
                    </div>

                    {editingStep.executor_class === 'AIStep' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                                Selecionar Prompt (dumont/prompts/)
                            </label>
                            <Select
                                options={prompts.map(p => ({ value: p.filename, label: p.name }))}
                                value={editingStep.manual_md || (prompts[0]?.filename || '')}
                                onChange={(e: any) => setEditingStep(prev => ({ ...prev, manual_md: e.target.value }))}
                                placeholder="Selecione o prompt..."
                            />
                        </div>
                    ) : (
                        <TextArea 
                            label={t('dumont:manual_md')} 
                            placeholder="Instruções para o Arquiteto..."
                            value={editingStep.manual_md || ''}
                            onChange={(e: any) => setEditingStep(prev => ({ ...prev, manual_md: e.target.value }))}
                        />
                    )}
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <Button variant="ghost" onClick={() => setIsModalOpen(false)}>{t('core:cancel')}</Button>
                        <Button variant="primary" onClick={handleSave} disabled={saving || !editingStep.title.trim()}>
                            {saving ? '...' : t('core:save')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {/* Modal de Intervenção / Visualização */}
            <Modal
                isOpen={isInterveneOpen}
                onClose={() => setIsInterveneOpen(false)}
                title={isReadOnly ? `📋 Histórico - ${interveneTarget?.workflowTitle || ''}` : "⚙️ Painel de Intervenção Dumont"}
                size="xl"
            >
                <div style={{ display: 'grid', gridTemplateColumns: isReadOnly ? '1fr' : '350px 1fr', gap: '2rem', height: '600px' }}>
                    {/* Coluna Esquerda: Histórico */}
                    <div style={{ borderRight: isReadOnly ? 'none' : '1px solid var(--border)', paddingRight: isReadOnly ? '0' : '1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Histórico da Conversa</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {interveneWorkflowData?.messages?.map((msg: any) => (
                                <div key={msg.id} style={{ 
                                    padding: '0.75rem', 
                                    borderRadius: '0.75rem', 
                                    background: msg.sender === 'user' ? 'rgba(var(--primary-rgb), 0.05)' : 'var(--bg-subtle)',
                                    border: '1px solid var(--border)',
                                    alignSelf: msg.sender === 'user' ? 'flex-start' : 'flex-end',
                                    width: '100%',
                                    fontSize: '0.875rem',
                                    position: 'relative'
                                }}>
                                    <div style={{ 
                                        fontWeight: 600, 
                                        fontSize: '0.65rem', 
                                        marginBottom: '0.25rem', 
                                        color: msg.sender === 'user' ? 'var(--primary)' : msg.sender === 'system' ? '#10b981' : 'var(--text-muted)',
                                        display: 'flex',
                                        justifyContent: 'space-between'
                                    }}>
                                        <span>{msg.sender === 'system' ? 'ADMIN' : msg.sender.toUpperCase()}</span>
                                        <span>{new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    {msg.metadata?.type && (
                                        <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#818cf8', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                                            [{msg.metadata.type}]
                                        </div>
                                    )}
                                    <div style={{ lineHeight: 1.5 }}>
                                        {(msg.metadata?.type === 'plan' || msg.metadata?.type === 'prototype') 
                                            ? `[${msg.metadata.type === 'plan' ? 'Plano de Atendimento' : 'Protótipo HTML'}] - ${msg.content.length} caracteres` 
                                            : msg.content}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Step Executions no read-only */}
                        {isReadOnly && interveneWorkflowData?.step_executions?.length > 0 && (
                            <div style={{ marginTop: '1rem' }}>
                                <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>Steps Executados</h4>
                                {interveneWorkflowData.step_executions.map((exec: any) => (
                                    <div key={exec.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                                        <span style={{ 
                                            width: '8px', height: '8px', borderRadius: '50%', 
                                            background: exec.status === 'COMPLETED' ? '#10b981' : exec.status === 'RUNNING' ? '#f59e0b' : '#6b7280'
                                        }} />
                                        <span style={{ fontWeight: 600 }}>{exec.step?.title || 'Step'}</span>
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({exec.status})</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {isReadOnly && (
                            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'flex-end', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                                <Button variant="ghost" onClick={() => setIsInterveneOpen(false)}>Fechar</Button>
                            </div>
                        )}
                    </div>

                    {/* Coluna Direita: Formulário de Resposta (SÓ em modo edição) */}
                    {!isReadOnly && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <div style={{ padding: '1rem', borderRadius: '0.75rem', background: 'linear-gradient(135deg, var(--primary), #6366f1)', color: 'white', boxShadow: '0 4px 12px rgba(var(--primary-rgb), 0.2)' }}>
                                <div style={{ fontSize: '0.75rem', opacity: 0.9, fontWeight: 500, textTransform: 'uppercase', marginBottom: '0.25rem' }}>Aguardando Ação no Step</div>
                                <div style={{ fontWeight: 700, fontSize: '1.25rem' }}>{interveneTarget?.stepTitle}</div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>Formato da Resposta</label>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        {[
                                            { id: 'text', label: 'Texto Simples', icon: '📝' },
                                            { id: 'question', label: 'Pergunta', icon: '❓' },
                                            { id: 'link', label: 'Link', icon: '🔗' },
                                            { id: 'plan', label: 'Plano Atendimento', icon: '📋' },
                                            { id: 'prototype', label: 'Protótipo', icon: '🎨' }
                                        ].map(type => (
                                            <Button 
                                                key={type.id}
                                                variant={selectedInterveneType === type.id ? 'primary' : 'ghost'}
                                                size="sm"
                                                onClick={() => setSelectedInterveneType(type.id as any)}
                                                style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                                            >
                                                <span>{type.icon}</span>
                                                {type.label}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
 
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <span>🚀</span> Saltar para Step (Opcional)
                                    </label>
                                    <Select 
                                        options={[
                                            { value: '', label: 'Próximo automático (vazio)' },
                                            ...steps.map(s => ({ value: s.id!, label: `${s.title} [${s.key}]` }))
                                        ]}
                                        value={nextStepId}
                                        onChange={(e: any) => setNextStepId(e.target.value)}
                                        placeholder="Selecione para pular ou voltar..."
                                    />
                                </div>

                            <TextArea
                                label="Conteúdo da Resposta (Suporta Markdown)"
                                placeholder={
                                    selectedInterveneType === 'plan' ? "Enumere as etapas e marcos do projeto..." :
                                    selectedInterveneType === 'question' ? "Cada linha com # vira uma opção clicável para o cliente" :
                                    selectedInterveneType === 'link' ? "Insira aqui o link (URL) que o cliente deve acessar..." :
                                    selectedInterveneType === 'prototype' ? "Cole aqui o HTML completo do protótipo..." :
                                    "Digite a mensagem que o Dumont enviará..."
                                }
                                value={interveneResponse}
                                onChange={(e: any) => setInterveneResponse(e.target.value)}
                                rows={selectedInterveneType === 'link' ? 4 : 8}
                                style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}
                            />

                            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                                <Button variant="ghost" size="sm" onClick={handleAddArtifact} disabled={!interveneResponse.trim()}>
                                    ➕ Adicionar ao Lote de Resposta
                                </Button>
                            </div>

                            {pendingArtifacts.length > 0 && (
                                <div style={{ padding: '0.75rem', borderRadius: '0.75rem', background: 'var(--bg-subtle)', border: '1px solid var(--border)', maxHeight: '150px', overflowY: 'auto' }}>
                                    <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Lote de Envio ({pendingArtifacts.length})</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        {pendingArtifacts.map((art, i) => (
                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '0.25rem' }}>
                                                <span><strong>{art.type.toUpperCase()}:</strong> {art.content.substring(0, 40)}{art.content.length > 40 && '...'}</span>
                                                <Button variant="ghost" size="sm" onClick={() => handleRemoveArtifact(i)} style={{ color: 'var(--danger)', padding: '0 0.5rem' }}>✕</Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                                <Button 
                                    variant="ghost" 
                                    onClick={() => setIsInterveneOpen(false)}
                                    disabled={intervening}
                                >
                                    {t('core:cancel')}
                                </Button>
                                
                                {!isReadOnly && (
                                    <>
                                        <Button 
                                            variant="secondary" 
                                            onClick={() => handleIntervene(true)} 
                                            loading={intervening}
                                            disabled={pendingArtifacts.length === 0 && !interveneResponse.trim()}
                                        >
                                            Confirmar e Aguardar
                                        </Button>

                                        <Button 
                                            variant="primary" 
                                            onClick={() => handleIntervene(false)} 
                                            loading={intervening}
                                            disabled={pendingArtifacts.length === 0 && !interveneResponse.trim()}
                                        >
                                            Confirmar e Prosseguir
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </Modal>
            <ConfirmDialog 
                isOpen={isDeleteDialogOpen}
                onCancel={() => setIsDeleteDialogOpen(false)}
                onConfirm={handleConfirmDelete}
                title="Excluir Step"
                description={`Deseja realmente excluir o step "${stepToDelete?.title}"? Esta ação removerá o step do fluxo de orquestração.`}
                confirmLabel="Excluir"
                cancelLabel="Cancelar"
                variant="danger"
            />
        </Section>
    );
};

export default AdminStepsPage;
