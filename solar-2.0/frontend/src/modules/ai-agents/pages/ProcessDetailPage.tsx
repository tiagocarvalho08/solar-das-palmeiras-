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
    const [selectedExec, setSelectedExec] = useState<any | null>(null);
    const [approvalItems, setApprovalItems] = useState<any[]>([]);
    const [confirmingExecs, setConfirmingExecs] = useState<Record<string, boolean>>({});
    const [selectedExecForLogs, setSelectedExecForLogs] = useState<any | null>(null);
    const [execLogs, setExecLogs] = useState<any[]>([]);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [selectedLogForModal, setSelectedLogForModal] = useState<any | null>(null);

    const loadData = async () => {
        try {
            const [procRes, execRes, queueRes] = await Promise.all([
                apiClient.get(`/ai-agents/processes/${processId}`),
                apiClient.get('/ai-agents/executions'),
                apiClient.get('/ai-agents/approval-queue')
            ]);
            setProcess(procRes.data);
            const filteredExec = (execRes.data || []).filter((e: any) => e.processId === processId);
            setExecutions(filteredExec);
            setApprovalItems(queueRes.data || []);

            if (filteredExec.length > 0) {
                setSelectedExec((prev: any) => {
                    if (!prev) return filteredExec[0];
                    const found = filteredExec.find((e: any) => e.id === prev.id);
                    return found || filteredExec[0];
                });
            } else {
                setSelectedExec(null);
            }
        } catch (error) {
            console.error('Erro ao carregar detalhes do processo:', error);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(() => {
            loadData();
        }, 4000);
        return () => clearInterval(interval);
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
        if (confirmingExecs[execId]) return;
        setConfirmingExecs(prev => ({ ...prev, [execId]: true }));
        try {
            const queueRes = await apiClient.get('/ai-agents/approval-queue');
            const pendingItem = (queueRes.data || []).find((q: any) => q.processExecutionId === execId && q.status === 'pending');
            if (pendingItem) {
                await apiClient.post(`/ai-agents/approval-queue/${pendingItem.id}/respond`, {
                    action: 'approved'
                });
                showToast('Ação confirmada com sucesso!');
                await loadData();
            } else {
                showToast('Nenhuma ação pendente de aprovação humana encontrada.');
            }
        } catch (error) {
            console.error('Erro ao aprovar ação do cliente:', error);
            showToast('Erro ao confirmar ação.', 'error');
        } finally {
            setConfirmingExecs(prev => ({ ...prev, [execId]: false }));
        }
    };

    const handleViewLogs = async (exec: any) => {
        setSelectedExecForLogs(exec);
        setLoadingLogs(true);
        try {
            const res = await apiClient.get(`/ai-agents/event-logs?processExecutionId=${exec.id}`);
            setExecLogs(res.data || []);
        } catch (error) {
            console.error('Erro ao buscar logs da execução:', error);
            showToast('Erro ao carregar logs da execução.', 'error');
        } finally {
            setLoadingLogs(false);
        }
    };

    const handleResumeExecution = async (execId: string) => {
        try {
            await apiClient.post(`/ai-agents/executions/${execId}/resume`);
            showToast('Execução retomada com sucesso!');
            await loadData();
        } catch (error) {
            console.error('Erro ao retomar execução:', error);
            showToast('Erro ao retomar execução.', 'error');
        }
    };

    const handleCancelExecution = async (execId: string) => {
        try {
            await apiClient.post(`/ai-agents/executions/${execId}/cancel`);
            showToast('Execução cancelada com sucesso!');
            await loadData();
        } catch (error) {
            console.error('Erro ao cancelar execução:', error);
            showToast('Erro ao cancelar execução.', 'error');
        }
    };

    const getAgentDotClass = (agent: string) => {
        const a = agent.toLowerCase();
        if (a.includes('hubspot')) return 'dot-hubspot';
        if (a.includes('email')) return 'dot-email';
        if (a.includes('drive')) return 'dot-drive';
        if (a.includes('web')) return 'dot-web';
        return 'dot-erp';
    };

    const getStatusBadgeClass = (status: string) => {
        const s = status.toLowerCase();
        if (s.includes('aguardando') || s.includes('waiting')) return 'log-status-waiting';
        if (s.includes('erro') || s.includes('failed')) return 'log-status-error';
        return 'log-status-done';
    };

    const steps = process.steps ? [...process.steps].sort((a: any, b: any) => a.order - b.order) : [];

    // Helper de status da etapa no processo
    const getStepStatus = (stepId: string) => {
        const targetExec = selectedExec || executions[0];
        if (!targetExec) return 'idle';

        if (targetExec.status === 'completed') {
            return 'done';
        }

        const stepIndex = steps.findIndex((s: any) => s.id === stepId);
        const currentIndex = steps.findIndex((s: any) => s.id === targetExec.currentStepId);

        if (stepIndex === -1) return 'idle';

        if (currentIndex === -1) {
            return 'idle';
        }

        if (stepIndex < currentIndex) {
            return 'done';
        }

        if (stepIndex === currentIndex) {
            if (targetExec.status === 'paused_for_approval') return 'waiting';
            if (targetExec.status === 'failed') return 'failed';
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
                            <h3>
                                {process.name}
                                {selectedExec && (
                                    <span style={{ fontWeight: 400, color: 'var(--text-light)', fontSize: '0.9rem', marginLeft: '8px' }}>
                                        · Execução #{selectedExec.id.substring(0, 8)}
                                    </span>
                                )}
                            </h3>
                            <div className="ai-agents-timeline-metadata">
                                <span>Status do Fluxo: <strong style={{ color: process.status === 'Ativo' ? '#059669' : '#6b7280' }}>{process.status}</strong></span>
                                {selectedExec && (
                                    <span>Status Execução: <strong style={{ color: selectedExec.status === 'completed' ? '#059669' : selectedExec.status === 'failed' ? '#ef4444' : selectedExec.status === 'cancelled' ? '#6b7280' : '#3b82f6' }}>
                                        {selectedExec.status === 'completed' ? 'Finalizado' : selectedExec.status === 'failed' ? 'Falhado' : selectedExec.status === 'cancelled' ? 'Cancelado' : selectedExec.status === 'paused_for_approval' ? 'Pausado' : 'Rodando'}
                                    </strong></span>
                                )}
                                <span>Início: <strong>{new Date(process.startDate).toLocaleDateString()}</strong></span>
                            </div>
                        </div>
                        <button className="ai-agents-btn-action ai-agents-btn-action-primary" style={{ backgroundColor: '#5850ec' }} onClick={handleRunFlow}>
                            <i className="fa-solid fa-play"></i> {t('timeline.runFlow')}
                        </button>
                    </div>

                    <div className="ai-agents-timeline-intro">
                        {process.description || 'Fluxo de IA automatizado'}. O operador intervém conforme as regras do MCP Gateway configuradas para as ferramentas da etapa.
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
                                                <span className={`ai-agents-timeline-step-type-pill ${
                                                    step.prompt === 'MANUAL' ? 'type-manual' : 
                                                    step.prompt.toLowerCase().includes('drive_write_file') ? 'type-approval' : ''
                                                }`}>
                                                    {step.prompt === 'MANUAL' ? 'Manual' : step.prompt.toLowerCase().includes('drive_write_file') ? 'Aprovação' : 'Automático'}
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
                                            <span>Agente: <strong>{step.prompt === 'MANUAL' ? 'Operador' : step.prompt.toLowerCase().includes('drive_') ? 'Drive' : 'AI Agent'}</strong></span>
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
                            <div 
                                key={exec.id} 
                                className="ai-agents-client-card-item"
                                style={{ 
                                    cursor: 'pointer',
                                    border: selectedExec?.id === exec.id ? '2px solid var(--primary)' : undefined,
                                    backgroundColor: selectedExec?.id === exec.id ? '#fafaff' : undefined,
                                    boxShadow: selectedExec?.id === exec.id ? 'var(--shadow-md)' : undefined
                                }}
                                onClick={() => setSelectedExec(exec)}
                            >
                                <div className="ai-agents-client-card-header-row">
                                    <span className="ai-agents-client-card-title">Execução #{exec.id.substring(0, 8)}</span>
                                    <span className={`ai-agents-client-card-step-badge ${
                                        exec.status === 'completed' ? 'badge-completed' : 
                                        exec.status === 'paused_for_approval' ? 'badge-paused' : 
                                        exec.status === 'failed' ? 'badge-failed' : 
                                        exec.status === 'cancelled' ? 'badge-cancelled' : 'badge-running'
                                    }`}>
                                        {exec.status === 'completed' ? 'Finalizado' : 
                                         exec.status === 'paused_for_approval' ? 'Pausado' : 
                                         exec.status === 'failed' ? 'Falhado' : 
                                         exec.status === 'cancelled' ? 'Cancelado' : 'Rodando'}
                                    </span>
                                </div>
                                {(() => {
                                    const pendingItem = approvalItems.find((q: any) => q.processExecutionId === exec.id && q.status === 'pending');
                                    if (pendingItem) {
                                        return (
                                            <p className="ai-agents-client-card-desc" style={{ fontWeight: 500, color: 'var(--text-dark)', whiteSpace: 'pre-line' }}>
                                                <strong>Ação proposta:</strong> {pendingItem.proposedAction}
                                            </p>
                                        );
                                    }
                                    return (
                                        <p className="ai-agents-client-card-desc">
                                            Iniciada em {new Date(exec.createdAt).toLocaleString()}.
                                        </p>
                                    );
                                })()}
                                {exec.status === 'paused_for_approval' && (() => {
                                    const pendingItem = approvalItems.find((q: any) => q.processExecutionId === exec.id && q.status === 'pending');
                                    if (pendingItem && (pendingItem.actionType === 'conversar' || pendingItem.action_type === 'conversar')) {
                                        return null;
                                    }
                                    return (
                                        <div className="ai-agents-client-card-actions-row" onClick={(e) => e.stopPropagation()}>
                                            <button 
                                                className="ai-agents-btn-client-confirm" 
                                                onClick={(e) => { e.stopPropagation(); handleConfirmClient(exec.id); }}
                                                disabled={confirmingExecs[exec.id]}
                                            >
                                                {confirmingExecs[exec.id] ? (
                                                    <><i className="fa-solid fa-spinner fa-spin"></i> Confirmando</>
                                                ) : (
                                                    <><i className="fa-solid fa-check"></i> Confirmar</>
                                                )}
                                            </button>
                                        </div>
                                    );
                                })()}
                                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '8px' }} onClick={(e) => e.stopPropagation()}>
                                    <button 
                                        className="ai-agents-btn-action ai-agents-btn-action-outline"
                                        style={{ padding: '2px 8px', fontSize: '0.675rem', height: '24px', minHeight: '24px' }}
                                        onClick={() => handleViewLogs(exec)}
                                    >
                                        <i className="fa-regular fa-eye"></i> Logs
                                    </button>
                                    {exec.status === 'failed' && (
                                        <button 
                                            className="ai-agents-btn-action ai-agents-btn-action-primary"
                                            style={{ padding: '2px 8px', fontSize: '0.675rem', backgroundColor: '#10b981', borderColor: '#10b981', height: '24px', minHeight: '24px' }}
                                            onClick={() => handleResumeExecution(exec.id)}
                                        >
                                            <i className="fa-solid fa-rotate-right"></i> Retomar
                                        </button>
                                    )}
                                    {(exec.status === 'running' || exec.status === 'paused_for_approval' || exec.status === 'failed') && (
                                        <button 
                                            className="ai-agents-btn-action"
                                            style={{ padding: '2px 8px', fontSize: '0.675rem', backgroundColor: '#ef4444', color: 'white', border: '1px solid #ef4444', height: '24px', minHeight: '24px' }}
                                            onClick={() => handleCancelExecution(exec.id)}
                                        >
                                            <i className="fa-solid fa-xmark"></i> Cancelar
                                        </button>
                                    )}
                                </div>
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

            {/* Modal de Logs de Eventos da Execução */}
            {selectedExecForLogs && (
                <div className="ai-agents-modal-mask" onClick={() => setSelectedExecForLogs(null)}>
                    <div className="ai-agents-modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px', width: '90%' }}>
                        <div className="ai-agents-modal-header-row">
                            <h3>Logs da Execução #{selectedExecForLogs.id.substring(0, 8)}</h3>
                            <button className="ai-agents-chat-panel-close-btn" onClick={() => setSelectedExecForLogs(null)}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <div className="ai-agents-modal-content-area" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                            <div style={{ marginBottom: '14px', fontSize: '0.8rem', color: 'var(--text-light)' }}>
                                Iniciada em: <strong>{new Date(selectedExecForLogs.createdAt).toLocaleString()}</strong> · Status: <span className={`ai-agents-client-card-step-badge ${
                                    selectedExecForLogs.status === 'completed' ? 'badge-completed' : 
                                    selectedExecForLogs.status === 'paused_for_approval' ? 'badge-paused' : 
                                    selectedExecForLogs.status === 'failed' ? 'badge-failed' : 
                                    selectedExecForLogs.status === 'cancelled' ? 'badge-cancelled' : 'badge-running'
                                }`}>{selectedExecForLogs.status === 'cancelled' ? 'Cancelado' : selectedExecForLogs.status}</span>
                            </div>

                            {loadingLogs ? (
                                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-light)' }}>
                                    <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '8px' }}></i> Carregando logs...
                                </div>
                            ) : execLogs.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-light)' }}>
                                    Nenhum log de evento gerado para esta execução.
                                </div>
                            ) : (
                                <table className="ai-agents-logs-table" style={{ fontSize: '0.8rem' }}>
                                    <thead>
                                        <tr>
                                            <th>ID</th>
                                            <th>Quando</th>
                                            <th>Agente</th>
                                            <th>Evento</th>
                                            <th>Status</th>
                                            <th style={{ width: '60px' }}>Detalhes</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {execLogs.map((log) => (
                                            <tr key={log.id}>
                                                <td className="ai-agents-log-id-code">{log.eventId}</td>
                                                <td>{new Date(log.createdAt).toLocaleDateString()} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                                <td>
                                                    <div className="ai-agents-log-agent-cell">
                                                        <span className={`ai-agents-agent-dot-indicator ${getAgentDotClass(log.agent)}`}></span>
                                                        <span>{log.agent}</span>
                                                    </div>
                                                </td>
                                                <td>{log.eventDescription}</td>
                                                <td>
                                                    <span className={`ai-agents-log-status-badge ${getStatusBadgeClass(log.status)}`}>
                                                        {log.status}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className="ai-agents-btn-log-action"
                                                        onClick={() => setSelectedLogForModal(log)}
                                                        title="Ver Detalhes"
                                                    >
                                                        <i className="fa-regular fa-eye"></i>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                        <div className="ai-agents-modal-footer-row">
                            <button className="ai-agents-btn-action ai-agents-btn-action-primary" onClick={() => setSelectedExecForLogs(null)}>
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal de Detalhes de Auditoria (Aninhado) */}
            {selectedLogForModal && (
                <div className="ai-agents-modal-mask" style={{ zIndex: 1100 }} onClick={() => setSelectedLogForModal(null)}>
                    <div className="ai-agents-modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', zIndex: 1110 }}>
                        <div className="ai-agents-modal-header-row">
                            <h3>Detalhes do Evento {selectedLogForModal.eventId}</h3>
                            <button className="ai-agents-chat-panel-close-btn" onClick={() => setSelectedLogForModal(null)}>
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                        <div className="ai-agents-modal-content-area" style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Identificador</strong>
                                    <span className="ai-agents-log-id-code" style={{ fontSize: '0.85rem' }}>{selectedLogForModal.eventId}</span>
                                </div>
                                <div>
                                    <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Quando</strong>
                                    <span>{new Date(selectedLogForModal.createdAt).toLocaleDateString()} às {new Date(selectedLogForModal.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                            </div>
                            
                            <hr style={{ border: '0', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />
                            
                            <div>
                                <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Processo</strong>
                                <span style={{ fontWeight: 600, color: 'var(--text-dark)' }}>{selectedLogForModal.processExecution?.process?.name || selectedLogForModal.agent}</span>
                            </div>
                            <div>
                                <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Descrição do Evento</strong>
                                <span style={{ lineHeight: '1.45', color: 'var(--text-gray)' }}>{selectedLogForModal.eventDescription}</span>
                            </div>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                    <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</strong>
                                    <span className={`ai-agents-log-status-badge ${getStatusBadgeClass(selectedLogForModal.status)}`}>
                                        {selectedLogForModal.status}
                                    </span>
                                </div>
                                <div>
                                    <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Cliente</strong>
                                    <span>{selectedLogForModal.client || 'Não se aplica'}</span>
                                </div>
                            </div>

                            {selectedLogForModal.stepExecution && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <hr style={{ border: '0', borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />
                                    <div>
                                        <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Enviado para a IA</strong>
                                        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '0.75rem', fontFamily: 'monospace', maxHeight: '100px', overflowY: 'auto' }}>
                                            {selectedLogForModal.stepExecution.promptInput || 'N/A'}
                                        </div>
                                    </div>
                                    <div>
                                        <strong style={{ color: 'var(--text-light)', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recebido da IA</strong>
                                        <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '0.75rem', fontFamily: 'monospace', maxHeight: '150px', overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                                            {selectedLogForModal.stepExecution.responseOutput || 'Ainda sem resposta'}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {selectedLogForModal.humanAction && (
                                <div style={{ background: '#f0f0ff', padding: '10px 12px', borderRadius: '6px', border: '1px solid #c7d2fe' }}>
                                    <strong style={{ color: '#4338ca', display: 'block', marginBottom: '2px', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ação Humana</strong>
                                    <span style={{ color: '#5850ec', fontWeight: 600 }}>{selectedLogForModal.humanAction}</span>
                                </div>
                            )}
                        </div>
                        <div className="ai-agents-modal-footer-row">
                            <button className="ai-agents-btn-action ai-agents-btn-action-primary" onClick={() => setSelectedLogForModal(null)}>
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Declaração de suporte a alternar views no componente
function switchView(viewId: string) {
    const navBtn = document.getElementById('nav-' + viewId);
    if (navBtn) navBtn.click();
}
