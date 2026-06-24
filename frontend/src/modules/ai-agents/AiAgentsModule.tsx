import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ProcessPage } from './pages/ProcessPage';
import { ProcessDetailPage } from './pages/ProcessDetailPage';
import { ApprovalQueuePage } from './pages/ApprovalQueuePage';
import { EventLogPage } from './pages/EventLogPage';
import { apiClient } from '../../core/api/apiClient';

// CSS do Módulo de Agentes Cognitivos
import './styles/ai-agents.css';

export const AiAgentsModule: React.FC = () => {
    const { t } = useTranslation('ai_agents');
    const [activeTab, setActiveTab] = useState<'processos' | 'detalhe-processo' | 'fila' | 'logs'>('processos');
    const [selectedProcess, setSelectedProcess] = useState<{ name: string; id: string } | null>(null);
    const [queueCount, setQueueCount] = useState(0);

    // Toast State
    const [toastMessage, setToastMessage] = useState('');
    const [toastActive, setToastActive] = useState(false);
    const [toastType, setToastType] = useState<'success' | 'error'>('success');

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToastMessage(message);
        setToastType(type);
        setToastActive(true);
        setTimeout(() => {
            setToastActive(false);
        }, 3000);
    };

    const loadPendingCount = async () => {
        try {
            const res = await apiClient.get('/ai-agents/approval-queue');
            setQueueCount((res.data || []).length);
        } catch (error) {
            console.error('Erro ao ler fila no módulo:', error);
        }
    };

    useEffect(() => {
        loadPendingCount();
    }, [activeTab]);

    const handleSelectProcess = (processName: string, processId: string) => {
        setSelectedProcess({ name: processName, id: processId });
        setActiveTab('detalhe-processo');
    };

    const handleBackToProcesses = () => {
        setSelectedProcess(null);
        setActiveTab('processos');
    };

    // Header títulos baseados na aba ativa
    const getViewTitle = () => {
        switch (activeTab) {
            case 'processos':
                return 'Processos';
            case 'detalhe-processo':
                return 'Processo';
            case 'fila':
                return 'Fila de aprovação';
            case 'logs':
                return 'Log de eventos';
            default:
                return 'Processos';
        }
    };

    const getViewSubtitle = () => {
        switch (activeTab) {
            case 'processos':
                return 'Fluxos automatizados em execução';
            case 'detalhe-processo':
                return 'Etapas e histórico do fluxo selecionado';
            case 'fila':
                return 'Tarefas que exigem aprovação humana para continuar';
            case 'logs':
                return 'Histórico completo de ações dos agentes cognitivos';
            default:
                return 'Fluxos automatizados';
        }
    };

    return (
        <div className="ai-agents-container">
            {/* Sidebar Local Módulo */}
            <div className="ai-agents-sidebar">
                <div className="ai-agents-menu-container">
                    <p className="ai-agents-menu-label">Operação</p>
                    <ul className="ai-agents-menu-list">
                        <li>
                            <div className={`ai-agents-menu-item ${activeTab === 'processos' || activeTab === 'detalhe-processo' ? 'active' : ''}`} onClick={handleBackToProcesses}>
                                <i className="fa-solid fa-route"></i>
                                <span>{t('menu.processes')}</span>
                            </div>
                        </li>
                        <li>
                            <div className={`ai-agents-menu-item ${activeTab === 'fila' ? 'active' : ''}`} id="nav-fila" onClick={() => setActiveTab('fila')}>
                                <i className="fa-solid fa-clipboard-check"></i>
                                <span>{t('menu.queue')}</span>
                                {queueCount > 0 && (
                                    <span className="ai-agents-sidebar-badge ai-agents-badge-blue">{queueCount}</span>
                                )}
                            </div>
                        </li>
                        <li>
                            <div className={`ai-agents-menu-item ${activeTab === 'logs' ? 'active' : ''}`} id="nav-logs" onClick={() => setActiveTab('logs')}>
                                <i className="fa-solid fa-list-ul"></i>
                                <span>{t('menu.logs')}</span>
                            </div>
                        </li>
                    </ul>
                </div>
            </div>

            {/* Painel Central */}
            <div className="ai-agents-main-view">
                {/* Header do Módulo */}
                <div className="ai-agents-topbar">
                    <div className="ai-agents-topbar-left">
                        <div className="ai-agents-view-info">
                            <h2>{getViewTitle()}</h2>
                            <p>{getViewSubtitle()}</p>
                        </div>
                    </div>
                    <div className="ai-agents-topbar-right">
                        <div className="ai-agents-search-container">
                            <i className="fa-solid fa-magnifying-glass"></i>
                            <input type="text" placeholder="Buscar cliente, evento, CNPJ..." />
                        </div>
                        <button className="ai-agents-btn-topbar" onClick={() => showToast('Configurações de notificações em breve.')}>
                            <i className="fa-regular fa-bell"></i>
                        </button>
                        <button className="ai-agents-btn-topbar" onClick={() => showToast('Abrindo definições globais da IA...')}>
                            <i className="fa-solid fa-sliders"></i>
                        </button>
                    </div>
                </div>

                {/* Alternância de Abas/Páginas */}
                {activeTab === 'processos' && (
                    <ProcessPage onSelectProcess={handleSelectProcess} showToast={showToast} />
                )}
                
                {activeTab === 'detalhe-processo' && selectedProcess && (
                    <ProcessDetailPage
                        processId={selectedProcess.id}
                        onBack={handleBackToProcesses}
                        showToast={showToast}
                    />
                )}

                {activeTab === 'fila' && (
                    <ApprovalQueuePage
                        showToast={showToast}
                        onQueueCountUpdate={setQueueCount}
                    />
                )}

                {activeTab === 'logs' && (
                    <EventLogPage showToast={showToast} />
                )}
            </div>

            {/* TOAST POPUP */}
            <div className={`ai-agents-toast-popup ${toastActive ? 'active' : ''} ${toastType}`}>
                {toastType === 'success' ? (
                    <i className="fa-solid fa-circle-check ai-agents-toast-success-icon"></i>
                ) : (
                    <i className="fa-solid fa-circle-exclamation ai-agents-toast-error-icon"></i>
                )}
                <span>{toastMessage}</span>
            </div>
        </div>
    );
};
export default AiAgentsModule;
