import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';
import { MarkdownViewer } from '../../../core/ui/MarkdownViewer';

interface ChatMessage {
    id: string;
    sender: 'user' | 'ai';
    message: string;
    createdAt: string;
}

interface ChatSidebarProps {
    isOpen: boolean;
    onClose: () => void;
    approvalItem: any;
    onActionCompleted: (action: 'approved' | 'rejected') => void;
    showToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
    isOpen,
    onClose,
    approvalItem,
    onActionCompleted,
    showToast
}) => {
    const { t } = useTranslation('ai_agents');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [rejecting, setRejecting] = useState(false);
    const [currentApprovalItem, setCurrentApprovalItem] = useState<any>(approvalItem);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const isSendingRef = useRef(false);

    const loadChatHistory = async () => {
        if (!approvalItem) return;
        try {
            const [chatRes, approvalRes] = await Promise.all([
                apiClient.get(`/ai-agents/approval-queue/${approvalItem.id}/chat`),
                apiClient.get(`/ai-agents/approval-queue/${approvalItem.id}`)
            ]);
            setMessages(chatRes.data || []);
            if (approvalRes.data) {
                setCurrentApprovalItem(approvalRes.data);
            }
        } catch (error) {
            console.error('Erro ao ler mensagens do chat:', error);
        }
    };

    useEffect(() => {
        setCurrentApprovalItem(approvalItem);
    }, [approvalItem]);

    useEffect(() => {
        let interval: any;
        if (isOpen && approvalItem?.id) {
            loadChatHistory();
            // Polling a cada 3 segundos para buscar novas mensagens em tempo real da IA
            interval = setInterval(() => {
                loadChatHistory();
            }, 3000);
        } else {
            setMessages([]);
        }
        return () => {
            if (interval) {
                clearInterval(interval);
            }
        };
    }, [isOpen, approvalItem?.id]);

    // Efeito de scroll automático para o final do chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    if (!isOpen || !currentApprovalItem) return null;

    const handleSendMessage = async () => {
        if (!inputText.trim() || loading || isSendingRef.current) return;
        isSendingRef.current = true;
        setLoading(true);

        const messageToSend = inputText;
        setInputText('');

        const tempUserMsg: ChatMessage = {
            id: 'temp-user',
            sender: 'user',
            message: messageToSend,
            createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, tempUserMsg]);

        try {
            await apiClient.post(`/ai-agents/approval-queue/${currentApprovalItem.id}/chat`, {
                message: messageToSend
            });
            // Recarrega o chat após a resposta
            setTimeout(() => {
                loadChatHistory();
                setLoading(false);
                isSendingRef.current = false;
            }, 1000);
        } catch (error) {
            console.error('Erro ao enviar mensagem:', error);
            setLoading(false);
            isSendingRef.current = false;
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter') {
            if (e.altKey || e.shiftKey) {
                return; // permite quebra de linha
            }
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleConfirm = async () => {
        if (confirming || rejecting) return;
        setConfirming(true);
        try {
            await apiClient.post(`/ai-agents/approval-queue/${currentApprovalItem.id}/respond`, {
                action: 'approved'
            });
            if (showToast) {
                showToast('Ação do agente confirmada com sucesso!');
            }
            onActionCompleted('approved');
            onClose();
        } catch (error: any) {
            console.error('Erro ao aprovar:', error);
            const errMsg = error.response?.data?.message || 'Erro ao executar a ação física.';
            if (showToast) {
                showToast(errMsg, 'error');
            }
        } finally {
            setConfirming(false);
        }
    };

    const handleReject = async () => {
        if (confirming || rejecting) return;
        setRejecting(true);
        try {
            await apiClient.post(`/ai-agents/approval-queue/${currentApprovalItem.id}/respond`, {
                action: 'rejected',
                comment: 'Rejeitado via Chat lateral'
            });
            if (showToast) {
                showToast('Ação do agente rejeitada!');
            }
            onActionCompleted('rejected');
            onClose();
        } catch (error: any) {
            console.error('Erro ao rejeitar:', error);
            const errMsg = error.response?.data?.message || 'Erro ao rejeitar a ação.';
            if (showToast) {
                showToast(errMsg, 'error');
            }
        } finally {
            setRejecting(false);
        }
    };

    const getAgentIconClass = (agent: string) => {
        const a = agent.toLowerCase();
        if (a.includes('hubspot')) return 'hubspot';
        if (a.includes('email')) return 'email';
        return 'drive';
    };

    return (
        <div className={`ai-agents-chat-panel ${isOpen ? 'open' : ''}`}>
            <div className="ai-agents-chat-header-bar">
                <div className="ai-agents-chat-agent-profile-area">
                    <div className={`ai-agents-chat-agent-avatar-circle ${getAgentIconClass(currentApprovalItem.agentName)}`}>
                        {currentApprovalItem.agentName.toLowerCase().includes('hubspot') && <i className="fa-brands fa-hubspot"></i>}
                        {currentApprovalItem.agentName.toLowerCase().includes('email') && <i className="fa-regular fa-envelope"></i>}
                        {!currentApprovalItem.agentName.toLowerCase().includes('hubspot') && !currentApprovalItem.agentName.toLowerCase().includes('email') && <i className="fa-solid fa-hard-drive"></i>}
                    </div>
                    <div className="ai-agents-chat-agent-title-text">
                        <h3>{currentApprovalItem.agentName}</h3>
                        <p><span className="ai-agents-status-dot-active"></span> Ativo · Evento <strong>{currentApprovalItem.eventId}</strong></p>
                    </div>
                </div>
                <button className="ai-agents-chat-panel-close-btn" onClick={onClose}>
                    <i className="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div className="ai-agents-chat-context-banner">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
                    <div>
                        <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>Processo</span>
                        <strong style={{ fontSize: '0.725rem', color: '#111827' }}>
                            {currentApprovalItem.processExecution?.process?.name || 'Carregando...'}
                        </strong>
                    </div>
                    <div>
                        <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>Etapa</span>
                        <strong style={{ fontSize: '0.725rem', color: '#111827' }}>
                            {currentApprovalItem.stepExecution?.step?.name || 'Carregando...'}
                        </strong>
                    </div>
                    <div>
                        <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>Data / Hora</span>
                        <strong style={{ fontSize: '0.725rem', color: '#111827' }}>
                            {new Date(currentApprovalItem.createdAt).toLocaleDateString()} às {new Date(currentApprovalItem.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </strong>
                    </div>
                    <div>
                        <span style={{ color: 'var(--text-light)', display: 'block', fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '2px' }}>Código do Evento</span>
                        <strong style={{ fontSize: '0.725rem', color: '#111827' }}>
                            {currentApprovalItem.eventId}
                        </strong>
                    </div>
                </div>
            </div>

            <div className="ai-agents-chat-messages-area">
                {/* Fallback de mensagem inicial do agente se o chat estiver vazio */}
                {messages.length === 0 && (
                    <div className="ai-agents-msg-bubble incoming">
                        Olá, eu sou o agente cognitivo da etapa. O fluxo foi pausado porque a execução necessita de sua validação. Como deseja prosseguir?
                        <div className="ai-agents-msg-time-stamp">
                            {new Date(currentApprovalItem.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                )}

                {messages.map((m, index) => (
                    <div key={index} className={`ai-agents-msg-bubble ${m.sender === 'user' ? 'outgoing' : 'incoming'}`}>
                        <MarkdownViewer content={m.message} />
                        <div className="ai-agents-msg-time-stamp">
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            <div className="ai-agents-chat-input-controls">
                <div className="ai-agents-chat-quick-suggestions">
                    <div className="ai-agents-suggestion-chip" onClick={() => setInputText(t('queue.whyAction'))}>
                        {t('queue.whyAction')}
                    </div>
                    <div className="ai-agents-suggestion-chip" onClick={() => setInputText(t('queue.tryOther'))}>
                        {t('queue.tryOther')}
                    </div>
                </div>

                <div className="ai-agents-input-row">
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder={t('queue.ask')}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        rows={1}
                    />
                    <button className="ai-agents-btn-chat-send" onClick={handleSendMessage} disabled={loading}>
                        <i className="fa-regular fa-paper-plane"></i>
                    </button>
                </div>

                <div className="ai-agents-chat-footer-actions">
                    <button 
                        className="ai-agents-chat-btn-reject" 
                        onClick={handleReject}
                        disabled={loading || confirming || rejecting}
                    >
                        {rejecting ? (
                            <><i className="fa-solid fa-spinner fa-spin"></i> Rejeitando...</>
                        ) : (
                            t('queue.reject')
                        )}
                    </button>
                    {currentApprovalItem.actionType !== 'conversar' && currentApprovalItem.action_type !== 'conversar' && (
                        <button 
                            className="ai-agents-chat-btn-confirm" 
                            onClick={handleConfirm}
                            disabled={loading || confirming || rejecting}
                        >
                            {confirming ? (
                                <><i className="fa-solid fa-spinner fa-spin"></i> Confirmando...</>
                            ) : (
                                t('queue.confirmExecution')
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
