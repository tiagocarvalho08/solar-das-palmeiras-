import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';

interface EventLogPageProps {
    showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const EventLogPage: React.FC<EventLogPageProps> = ({ showToast }) => {
    const { t } = useTranslation('ai_agents');
    const [logs, setLogs] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedAgent, setSelectedAgent] = useState('');
    const [selectedStatus, setSelectedStatus] = useState('');
    const [selectedLogForModal, setSelectedLogForModal] = useState<any | null>(null);

    const loadLogs = async () => {
        try {
            const params: any = {};
            if (selectedAgent) params.agent = selectedAgent;
            if (selectedStatus) params.status = selectedStatus;

            const res = await apiClient.get('/ai-agents/event-logs', { params });
            setLogs(res.data || []);
        } catch (error) {
            console.error('Erro ao ler logs de eventos:', error);
        }
    };

    useEffect(() => {
        loadLogs();
    }, [selectedAgent, selectedStatus]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        loadLogs();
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

    // Filtro local simples de busca em texto do evento
    const filteredLogs = logs.filter(log => 
        log.eventDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.eventId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.client && log.client.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="ai-agents-view-pane">
            <div className="ai-agents-logs-card">
                <div className="ai-agents-logs-filter-row">
                    <form className="ai-agents-logs-filters-left" onSubmit={handleSearch}>
                        <input
                            type="text"
                            placeholder={t('logs.searchPlaceholder')}
                            className="ai-agents-select-filter"
                            style={{ width: '200px' }}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        
                        <select
                            className="ai-agents-select-filter"
                            value={selectedAgent}
                            onChange={(e) => setSelectedAgent(e.target.value)}
                        >
                            <option value="">{t('logs.allAgents')}</option>
                            <option value="HubSpot">HubSpot</option>
                            <option value="Drive">Drive</option>
                            <option value="Email">Email</option>
                            <option value="Web">Web</option>
                            <option value="ERP">ERP</option>
                        </select>

                        <select
                            className="ai-agents-select-filter"
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                        >
                            <option value="">{t('logs.allStatus')}</option>
                            <option value="Aguardando">Aguardando</option>
                            <option value="Erro">Erro</option>
                            <option value="Executado">Executado</option>
                        </select>

                        <button type="submit" className="ai-agents-btn-action ai-agents-btn-action-outline">
                            Filtrar
                        </button>
                    </form>
                    <div className="ai-agents-logs-count-info">
                        <strong>{filteredLogs.length}</strong> {t('logs.eventsFound')}
                        <button
                            className="ai-agents-btn-action ai-agents-btn-action-outline"
                            style={{ display: 'inline-flex', padding: '4px 10px', marginLeft: '12px' }}
                            onClick={() => showToast('Exportando log de auditoria para CSV...')}
                        >
                            <i className="fa-solid fa-file-export"></i> {t('logs.export')}
                        </button>
                    </div>
                </div>

                <table className="ai-agents-logs-table">
                    <thead>
                        <tr>
                            <th>{t('logs.id')}</th>
                            <th>{t('logs.when')}</th>
                            <th>Processo</th>
                            <th>{t('logs.event')}</th>
                            <th>{t('logs.client')}</th>
                            <th>{t('logs.status')}</th>
                            <th style={{ width: '60px' }}>{t('logs.actions')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredLogs.map((log) => (
                            <tr key={log.id}>
                                <td className="ai-agents-log-id-code">{log.eventId}</td>
                                <td>{new Date(log.createdAt).toLocaleDateString()} {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                                <td>
                                    <div className="ai-agents-log-agent-cell">
                                        <span className={`ai-agents-agent-dot-indicator ${getAgentDotClass(log.agent)}`}></span>
                                        <span>{log.processExecution?.process?.name || log.agent}</span>
                                    </div>
                                </td>
                                <td>{log.eventDescription}</td>
                                <td>{log.client || 'Não se aplica'}</td>
                                <td>
                                    <span className={`ai-agents-log-status-badge ${getStatusBadgeClass(log.status)}`}>
                                        {log.status === 'Aguardando' ? t('logs.waiting') : log.status === 'Erro' ? t('logs.error') : t('logs.done')}
                                    </span>
                                </td>
                                <td>
                                    <button
                                        className="ai-agents-btn-log-action"
                                        onClick={() => setSelectedLogForModal(log)}
                                        title="Ver Detalhes de Auditoria"
                                    >
                                        <i className="fa-regular fa-eye"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}

                        {filteredLogs.length === 0 && (
                            <tr>
                                <td colSpan={9} style={{ textAlign: 'center', padding: '24px', color: 'var(--text-light)' }}>
                                    Nenhum log de evento encontrado para os critérios selecionados.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal de Detalhes da Auditoria */}
            {selectedLogForModal && (
                <div className="ai-agents-modal-mask" onClick={() => setSelectedLogForModal(null)}>
                    <div className="ai-agents-modal-container" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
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
