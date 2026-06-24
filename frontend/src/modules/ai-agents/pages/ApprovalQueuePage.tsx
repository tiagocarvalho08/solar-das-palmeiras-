import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';
import { ChatSidebar } from '../ui/ChatSidebar';

interface ApprovalQueuePageProps {
    showToast: (msg: string, type?: 'success' | 'error') => void;
    onQueueCountUpdate: (count: number) => void;
}

export const ApprovalQueuePage: React.FC<ApprovalQueuePageProps> = ({ showToast, onQueueCountUpdate }) => {
    const { t } = useTranslation('ai_agents');
    const [queueItems, setQueueItems] = useState<any[]>([]);
    const [selectedItem, setSelectedItem] = useState<any | null>(null);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [processingItems, setProcessingItems] = useState<Record<string, 'confirming' | 'rejecting'>>({});

    const loadQueue = async () => {
        try {
            const res = await apiClient.get('/ai-agents/approval-queue');
            const data = res.data || [];
            setQueueItems(data);
            onQueueCountUpdate(data.length);
        } catch (error) {
            console.error('Erro ao carregar fila de aprovação:', error);
        }
    };

    useEffect(() => {
        loadQueue();
    }, []);

    const handleConfirm = async (item: any) => {
        if (processingItems[item.id]) return;
        setProcessingItems(prev => ({ ...prev, [item.id]: 'confirming' }));
        try {
            await apiClient.post(`/ai-agents/approval-queue/${item.id}/respond`, {
                action: 'approved'
            });
            showToast('Ação do agente confirmada com sucesso!');
            await loadQueue();
        } catch (error) {
            console.error('Erro ao aprovar:', error);
            showToast('Erro ao confirmar ação.', 'error');
        } finally {
            setProcessingItems(prev => {
                const copy = { ...prev };
                delete copy[item.id];
                return copy;
            });
        }
    };

    const handleReject = async (item: any) => {
        if (processingItems[item.id]) return;
        setProcessingItems(prev => ({ ...prev, [item.id]: 'rejecting' }));
        try {
            await apiClient.post(`/ai-agents/approval-queue/${item.id}/respond`, {
                action: 'rejected',
                comment: 'Rejeitado via Painel do Operador'
            });
            showToast('Ação do agente rejeitada!');
            await loadQueue();
        } catch (error) {
            console.error('Erro ao rejeitar:', error);
            showToast('Erro ao rejeitar ação.', 'error');
        } finally {
            setProcessingItems(prev => {
                const copy = { ...prev };
                delete copy[item.id];
                return copy;
            });
        }
    };

    const handleOpenChat = (item: any) => {
        setSelectedItem(item);
        setIsChatOpen(true);
    };

    const getAgentIconClass = (agent: string) => {
        const a = agent.toLowerCase();
        if (a.includes('hubspot')) return 'hubspot';
        if (a.includes('email')) return 'email';
        return 'drive';
    };

    const getConfidenceColorClass = (confidence: number) => {
        if (confidence >= 90) return 'ai-agents-conf-green';
        return 'ai-agents-conf-yellow';
    };

    return (
        <div className="ai-agents-view-pane">
            <div className="ai-agents-approval-queue-container">
                <div className="ai-agents-queue-summary-row">
                    <div className="ai-agents-queue-summary-text">
                        Há <strong>{queueItems.length}</strong> {t('queue.tasksWaiting')}.
                    </div>
                    <button className="ai-agents-btn-action ai-agents-btn-action-outline" onClick={loadQueue}>
                        <i className="fa-solid fa-arrows-rotate"></i> {t('queue.updateQueue')}
                    </button>
                </div>

                {queueItems.map((item) => (
                    <div key={item.id} className="ai-agents-approval-queue-card">
                        <div className="ai-agents-queue-card-top-bar">
                            <div className="ai-agents-queue-card-agent-profile">
                                <div className={`ai-agents-queue-card-agent-icon ${getAgentIconClass(item.agentName)}`}>
                                    {item.agentName.toLowerCase().includes('hubspot') && <i className="fa-brands fa-hubspot"></i>}
                                    {item.agentName.toLowerCase().includes('email') && <i className="fa-regular fa-envelope"></i>}
                                    {!item.agentName.toLowerCase().includes('hubspot') && !item.agentName.toLowerCase().includes('email') && <i className="fa-solid fa-hard-drive"></i>}
                                </div>
                                <div className="ai-agents-queue-card-agent-info">
                                    <h4>{item.eventId} {item.agentName} · Cliente em Processamento</h4>
                                    <p>Recebido em: {new Date(item.createdAt).toLocaleDateString()} às {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>
                            <div className="ai-agents-queue-card-time-badge">
                                <i className="fa-regular fa-clock"></i> Pendente
                            </div>
                        </div>
                        <div className="ai-agents-queue-card-body">
                            <div className="ai-agents-queue-card-event-title">Validação de Ação Proposta pelo Agente</div>
                            <p className="ai-agents-queue-card-event-desc">
                                O agente cognitivo de IA executou o prompt da etapa do processo e propõe a execução de uma ferramenta (tool) que requer aprovação de integridade antes da conclusão física.
                            </p>
                            
                            {/* Box de Ação Proposta */}
                            <div className="ai-agents-proposal-box">
                                <i className="fa-solid fa-arrow-right ai-agents-proposal-arrow"></i>
                                <div className="ai-agents-proposal-text-block">
                                    <h5>{t('queue.proposedAction')}</h5>
                                    <p style={{ whiteSpace: 'pre-line' }}>{item.proposedAction}</p>
                                </div>
                            </div>
                        </div>
                        <div className="ai-agents-queue-card-footer">
                            <div className="ai-agents-confidence-row">
                                <span>{t('queue.confidence')}: <strong>{item.confidence}%</strong></span>
                                <div className="ai-agents-confidence-slider-bg">
                                    <div className={`ai-agents-confidence-slider-fill ${getConfidenceColorClass(item.confidence)}`} style={{ width: `${item.confidence}%` }}></div>
                                </div>
                            </div>
                            <div className="ai-agents-queue-actions-group">
                                <button className="ai-agents-btn-queue ai-agents-btn-queue-chat" onClick={() => handleOpenChat(item)}>
                                    <i className="fa-regular fa-comment-dots"></i> {t('queue.talk')}
                                </button>
                                <button 
                                    className="ai-agents-btn-queue ai-agents-btn-queue-reject" 
                                    onClick={() => handleReject(item)}
                                    disabled={!!processingItems[item.id]}
                                >
                                    {processingItems[item.id] === 'rejecting' ? (
                                        <><i className="fa-solid fa-spinner fa-spin"></i> Rejeitando...</>
                                    ) : (
                                        <><i className="fa-solid fa-xmark"></i> {t('queue.reject')}</>
                                    )}
                                </button>
                                {item.actionType !== 'conversar' && item.action_type !== 'conversar' && (
                                    <button 
                                        className="ai-agents-btn-queue ai-agents-btn-queue-confirm" 
                                        onClick={() => handleConfirm(item)}
                                        disabled={!!processingItems[item.id]}
                                    >
                                        {processingItems[item.id] === 'confirming' ? (
                                            <><i className="fa-solid fa-spinner fa-spin"></i> Confirmando...</>
                                        ) : (
                                            <><i className="fa-solid fa-check"></i> {t('queue.approve')}</>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}

                {queueItems.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '48px', background: 'white', borderRadius: '8px', border: '1px solid var(--border-color)', color: 'var(--text-light)' }}>
                        <i className="fa-solid fa-clipboard-check" style={{ fontSize: '2.5rem', color: '#10b981', marginBottom: '12px' }}></i>
                        <h4 style={{ color: '#111827', marginBottom: '4px' }}>Fila Vazia</h4>
                        <p style={{ fontSize: '0.775rem' }}>Não há tarefas pendentes de aprovação humana no momento.</p>
                    </div>
                )}
            </div>

            <ChatSidebar
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                approvalItem={selectedItem}
                onActionCompleted={loadQueue}
                showToast={showToast}
            />
        </div>
    );
};
