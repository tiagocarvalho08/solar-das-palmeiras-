import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';

interface ProcessDetailPageProps {
    processId: string;
    onBack: () => void;
    showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const ProcessDetailPage: React.FC<ProcessDetailPageProps> = ({ processId, onBack, showToast }) => {
    const { t } = useTranslation('ai_agents');
    const [process, setProcess] = useState<any | null>(null);
    const [executions, setExecutions] = useState<any[]>([]);

    const loadData = async () => {
        try {
            const [procRes, execRes] = await Promise.all([
                apiClient.get(`/ai-agents/processes/${processId}`),
                apiClient.get('/ai-agents/executions')
            ]);
            setProcess(procRes.data);
            // Filtra execuções deste processo
            const filteredExec = (execRes.data || []).filter((e: any) => e.processId === processId);
            setExecutions(filteredExec);
        } catch (error) {
            console.error('Erro ao carregar detalhes do processo:', error);
        }
    };

    useEffect(() => {
        loadData();
    }, [processId]);

    if (!process) {
        return (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-light)' }}>
                Carregando detalhes do processo...
            </div>
        );
    }

    const handleRunFlow = async () => {
        try {
            await apiClient.post(`/ai-agents/processes/${processId}/execute`);
            showToast('Execução do fluxo iniciada!');
            loadData();
        } catch (error) {
            console.error('Erro ao executar fluxo:', error);
            showToast('Erro ao iniciar execução.', 'error');
        }
    };

    const handleConfirmClient = async (execId: string) => {
        // Encontrar a aprovação pendente desta execução para aprovar
        try {
            const queueRes = await apiClient.get('/ai-agents/approval-queue');
            const pendingItem = (queueRes.data || []).find((q: any) => q.processExecutionId === execId && q.status === 'pending');
            if (pendingItem) {
                await apiClient.post(`/ai-agents/approval-queue/${pendingItem.id}/respond`, {
                    action: 'approved'
                });
                showToast('Ação confirmada com sucesso!');
                loadData();
            } else {
                showToast('Nenhuma ação pendente de aprovação humana encontrada.');
            }
        } catch (error) {
            console.error('Erro ao aprovar ação do cliente:', error);
        }
    };

    const steps = process.steps ? [...process.steps].sort((a: any, b: any) => a.order - b.order) : [];

    // Helper de status da etapa no processo
    const getStepStatus = (stepId: string) => {
        if (executions.length === 0) return 'idle';

        // A primeira execução é a mais recente
        const latestExec = executions[0];

        if (latestExec.status === 'completed') {
            return 'done';
        }

        const stepIndex = steps.findIndex((s: any) => s.id === stepId);
        const currentIndex = steps.findIndex((s: any) => s.id === latestExec.currentStepId);

        if (stepIndex === -1) return 'idle';

        if (currentIndex === -1) {
            return 'idle';
        }

        if (stepIndex < currentIndex) {
            return 'done';
        }

        if (stepIndex === currentIndex) {
            if (latestExec.status === 'paused_for_approval') return 'waiting';
            if (latestExec.status === 'failed') return 'failed';
            return 'running';
        }

        return 'idle';
    };

    return (
        <div className="ai-agents-view-pane">
            <div style={{ marginBottom: '16px' }}>
                <button className="ai-agents-btn-action ai-agents-btn-action-outline" onClick={onBack}>
                    <i className="fa-solid fa-arrow-left"></i> Voltar aos Processos
                </button>
            </div>

            <div className="ai-agents-timeline-grid">
                {/* Lado Esquerdo: Timeline das Etapas */}
                <div className="ai-agents-timeline-card-main">
                    <div className="ai-agents-timeline-card-header">
                        <div className="ai-agents-timeline-card-header-left">
                            <h3>{process.name}</h3>
                            <div className="ai-agents-timeline-metadata">
                                <span>Status: <strong style={{ color: process.status === 'Ativo' ? '#059669' : '#6b7280' }}>{process.status}</strong></span>
                                <span>Início: <strong>{new Date(process.startDate).toLocaleDateString()}</strong></span>
                                <span>Término: <strong>{process.endDate ? new Date(process.endDate).toLocaleDateString() : 'Não definido'}</strong></span>
                            </div>
                        </div>
                        <button className="ai-agents-btn-action ai-agents-btn-action-primary" style={{ backgroundColor: '#5850ec' }} onClick={handleRunFlow}>
                            <i className="fa-solid fa-play"></i> {t('timeline.runFlow')}
                        </button>
                    </div>

                    <div className="ai-agents-timeline-intro">
                        {process.description || 'Fluxo Cognitivo automatizado'}. O operador intervém conforme as regras do MCP Gateway configuradas para as ferramentas da etapa.
                    </div>

                    <div className="ai-agents-timeline-list">
                        {steps.map((step: any, index: number) => {
                            const stepStatus = getStepStatus(step.id);
                            return (
                                <div key={step.id} className={`ai-agents-timeline-step-item ${
                                    stepStatus === 'done' ? 'step-done' : 
                                    stepStatus === 'waiting' ? 'step-waiting' : 
                                    stepStatus === 'failed' ? 'step-failed' :
                                    stepStatus === 'running' ? 'step-running' : ''
                                }`}>
                                    <div className="ai-agents-timeline-step-bullet">
                                        {stepStatus === 'done' ? <i className="fa-solid fa-check"></i> : 
                                         stepStatus === 'failed' ? <i className="fa-solid fa-xmark"></i> :
                                         stepStatus === 'running' ? <i className="fa-solid fa-spinner fa-spin"></i> : 
                                         index + 1}
                                    </div>
                                    <div className="ai-agents-timeline-step-card">
                                        <div className="ai-agents-timeline-step-card-header">
                                            <span className="ai-agents-timeline-step-title">
                                                {step.name} 
                                                <span className={`ai-agents-timeline-step-type-pill ${step.prompt.toLowerCase().includes('drive_write_file') ? 'type-approval' : ''}`}>
                                                    {step.prompt.toLowerCase().includes('drive_write_file') ? 'Aprovação' : 'Automático'}
                                                </span>
                                            </span>
                                            {stepStatus === 'done' && (
                                                <span style={{ color: '#10b981', fontSize: '0.725rem', fontWeight: 500 }}>
                                                    <i className="fa-solid fa-circle-check"></i> Concluído
                                                </span>
                                            )}
                                            {stepStatus === 'failed' && (
                                                <span style={{ color: '#ef4444', fontSize: '0.725rem', fontWeight: 500 }}>
                                                    <i className="fa-solid fa-circle-xmark"></i> Falhou
                                                </span>
                                            )}
                                            {stepStatus === 'running' && (
                                                <span style={{ color: '#3b82f6', fontSize: '0.725rem', fontWeight: 500 }}>
                                                    <i className="fa-solid fa-circle-notch fa-spin"></i> Executando
                                                </span>
                                            )}
                                            {stepStatus === 'waiting' && (
                                                <span style={{ color: '#b45309', fontSize: '0.725rem', fontWeight: 500 }}>
                                                    <i className="fa-regular fa-clock"></i> Aguardando Operador
                                                </span>
                                            )}
                                        </div>
                                        <p className="ai-agents-timeline-step-card-desc">{step.description || 'Executa regras via prompt estruturado.'}</p>
                                        <div className="ai-agents-timeline-step-card-footer">
                                            <span>Agente: <strong>{step.prompt.toLowerCase().includes('drive_') ? 'Drive' : 'AI Agent'}</strong></span>
                                            {stepStatus === 'waiting' && (
                                                <button className="ai-agents-btn-view-queue" onClick={() => switchView('fila')}>
                                                    Ver na fila de aprovação <i className="fa-solid fa-arrow-right"></i>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Lado Direito: Execuções do Fluxo */}
                <div className="ai-agents-timeline-card-sidebar">
                    <div className="ai-agents-sidebar-header-row">
                        <h4>Execuções do Fluxo</h4>
                        <span className="count-badge">{executions.length}</span>
                    </div>

                    <div className="client-cards-list">
                        {executions.map((exec) => (
                            <div key={exec.id} className="ai-agents-client-card-item">
                                <div className="ai-agents-client-card-header-row">
                                    <span className="ai-agents-client-card-title">Execução #{exec.id.substring(0, 8)}</span>
                                    <span className={`ai-agents-client-card-step-badge ${
                                        exec.status === 'completed' ? 'badge-completed' : 
                                        exec.status === 'paused_for_approval' ? 'badge-paused' : 
                                        exec.status === 'failed' ? 'badge-failed' : 'badge-running'
                                    }`}>
                                        {exec.status === 'completed' ? 'Finalizado' : 
                                         exec.status === 'paused_for_approval' ? 'Pausado' : 
                                         exec.status === 'failed' ? 'Falhado' : 'Rodando'}
                                    </span>
                                </div>
                                <p className="ai-agents-client-card-desc">
                                    Iniciada em {new Date(exec.createdAt).toLocaleString()}.
                                    {exec.status === 'paused_for_approval' && ' Requer aprovação da ação sugerida pela IA.'}
                                </p>
                                {exec.status === 'paused_for_approval' && (
                                    <div className="ai-agents-client-card-actions-row">
                                        <button className="ai-agents-btn-client-confirm" onClick={() => handleConfirmClient(exec.id)}>
                                            <i className="fa-solid fa-check"></i> Confirmar
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}

                        {executions.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '16px', color: 'var(--text-light)', fontSize: '0.75rem' }}>
                                Nenhuma execução ativa para este processo.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Declaração de suporte a alternar views no componente
function switchView(viewId: string) {
    const navBtn = document.getElementById('nav-' + viewId);
    if (navBtn) navBtn.click();
}
