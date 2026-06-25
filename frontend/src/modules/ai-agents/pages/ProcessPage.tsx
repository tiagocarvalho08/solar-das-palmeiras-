import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { apiClient } from '../../../core/api/apiClient';
import { ProcessModal } from '../ui/ProcessModal';

interface ProcessPageProps {
    onSelectProcess: (processName: string, processId: string) => void;
    showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const ProcessPage: React.FC<ProcessPageProps> = ({ onSelectProcess, showToast }) => {
    const { t } = useTranslation('ai_agents');
    const [processes, setProcesses] = useState<any[]>([]);
    const [executions, setExecutions] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [processToEdit, setProcessToEdit] = useState<any | undefined>(undefined);
    const [filterStatus, setFilterStatus] = useState<'ativos' | 'inativos'>('ativos');

    const loadData = async () => {
        try {
            const [procRes, execRes] = await Promise.all([
                apiClient.get('/ai-agents/processes'),
                apiClient.get('/ai-agents/executions')
            ]);
            setProcesses(procRes.data || []);
            setExecutions(execRes.data || []);
        } catch (error) {
            console.error('Erro ao ler processos/execuções:', error);
        }
    };

    useEffect(() => {
        loadData();
        const interval = setInterval(() => {
            loadData();
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    const handleSaveProcess = async (formData: any) => {
        try {
            if (formData.id) {
                // Editar
                await apiClient.put(`/ai-agents/processes/${formData.id}`, formData);
                showToast('Processo atualizado com sucesso!');
            } else {
                // Criar
                await apiClient.post('/ai-agents/processes', formData);
                showToast('Novo processo criado com sucesso!');
            }
            setIsModalOpen(false);
            loadData();
        } catch (error) {
            console.error('Erro ao salvar processo:', error);
            showToast('Erro ao salvar processo.', 'error');
        }
    };

    const handleOpenEdit = (e: React.MouseEvent, process: any) => {
        e.stopPropagation();
        setProcessToEdit(process);
        setIsModalOpen(true);
    };

    const handleOpenNew = () => {
        setProcessToEdit(undefined);
        setIsModalOpen(true);
    };

    // Helpers
    const getRunningCount = (processId: string) => {
        return executions.filter(e => e.processId === processId && (e.status === 'running' || e.status === 'paused_for_approval')).length;
    };

    const getCompletedCount = (processId: string) => {
        return executions.filter(e => e.processId === processId && e.status === 'completed').length;
    };

    const getAwaitingUserCount = (processId: string) => {
        return executions.filter(e => e.processId === processId && e.status === 'paused_for_approval').length;
    };

    const getBoxClassByIcon = (processName: string) => {
        const p = processName.toLowerCase();
        if (p.includes('certificado')) return 'ai-agents-purple-box';
        if (p.includes('emissão') || p.includes('nfs')) return 'ai-agents-blue-box';
        if (p.includes('documentos') || p.includes('classificação')) return 'ai-agents-pink-box';
        if (p.includes('fiscal') || p.includes('municipal')) return 'ai-agents-red-box';
        return 'ai-agents-gray-box';
    };

    const getIconByProcessName = (processName: string) => {
        const p = processName.toLowerCase();
        if (p.includes('certificado')) return <i className="fa-solid fa-shield-halved"></i>;
        if (p.includes('emissão') || p.includes('nfs')) return <i className="fa-solid fa-file-invoice-dollar"></i>;
        if (p.includes('documentos') || p.includes('classificação')) return <i className="fa-solid fa-folder-tree"></i>;
        if (p.includes('fiscal') || p.includes('municipal')) return <i className="fa-solid fa-globe"></i>;
        if (p.includes('onboarding')) return <i className="fa-solid fa-user-plus"></i>;
        return <i className="fa-solid fa-calculator"></i>;
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkHasEnded = (proc: any) => {
        if (!proc.endDate) return false;
        const endD = new Date(proc.endDate);
        if (isNaN(endD.getTime())) return false;
        const endDateStr = endD.toISOString().substring(0, 10);
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const todayStr = `${year}-${month}-${day}`;
        return endDateStr < todayStr;
    };

    const isProcessInactive = (proc: any) => {
        return proc.status === 'Pausado' || checkHasEnded(proc);
    };

    const filteredProcesses = processes.filter((proc) => {
        const isInactive = isProcessInactive(proc);
        if (filterStatus === 'ativos') {
            return !isInactive;
        } else {
            return isInactive;
        }
    });

    const activeProcessesCount = processes.filter(p => !isProcessInactive(p)).length;

    return (
        <div className="ai-agents-view-pane">
            <div className="ai-agents-summary-bar">
                <div className="ai-agents-summary-info">
                    <span className="bold-val">{activeProcessesCount}</span> {t('processes.active')} · <span className="green-val">{executions.filter(e => e.status === 'running' || e.status === 'paused_for_approval').length}</span> {t('processes.running')}
                </div>
                <div className="ai-agents-summary-bar-right">
                    <div className="ai-agents-toggle-group">
                        <button 
                            className={`ai-agents-btn-toggle-tab ${filterStatus === 'ativos' ? 'active' : ''}`}
                            onClick={() => setFilterStatus('ativos')}
                        >
                            Ativos
                        </button>
                        <button 
                            className={`ai-agents-btn-toggle-tab ${filterStatus === 'inativos' ? 'active' : ''}`}
                            onClick={() => setFilterStatus('inativos')}
                        >
                            Inativos
                        </button>
                    </div>
                    <button className="ai-agents-btn-action ai-agents-btn-action-primary" onClick={handleOpenNew}>
                        <i className="fa-solid fa-plus"></i> {t('processes.newProcess')}
                    </button>
                </div>
            </div>

            <div className="ai-agents-grid-layout">
                {filteredProcesses.map((proc) => {
                    const running = getRunningCount(proc.id);
                    const completedCount = getCompletedCount(proc.id);
                    const awaiting = getAwaitingUserCount(proc.id);
                    const hasEnded = checkHasEnded(proc);
                    const displayStatus = hasEnded ? 'Inativo' : (proc.status === 'Ativo' ? 'Ativo' : 'Pausado');
                    const pillClass = displayStatus === 'Ativo' ? 'ai-agents-status-pill-running' : 'ai-agents-status-pill-paused';

                    return (
                        <div
                            key={proc.id}
                            className="ai-agents-process-card"
                            onClick={() => onSelectProcess(proc.name, proc.id)}
                        >
                            <div className="ai-agents-card-top">
                                <div className="ai-agents-card-title-block">
                                    <div className={`ai-agents-card-logo-box ${getBoxClassByIcon(proc.name)}`}>
                                        {getIconByProcessName(proc.name)}
                                    </div>
                                    <div>
                                        <h3>{proc.name}</h3>
                                        <p>{proc.description || 'Fluxo de IA automatizado'} · {proc.steps?.length || 0} etapas</p>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                                    <span className={`ai-agents-status-pill ${pillClass}`}>
                                        {displayStatus}
                                    </span>
                                </div>
                            </div>

                            <div className="ai-agents-card-body-metrics">
                                <div className="ai-agents-metric-block">
                                    <div className="ai-agents-metric-val">
                                        {running} <i className="fa-solid fa-circle" style={{ fontSize: '0.45rem', color: '#10b981', marginLeft: '4px' }}></i>
                                    </div>
                                    <div className="ai-agents-metric-label">Em execução</div>
                                </div>
                                <div className="ai-agents-metric-block">
                                    <div className="ai-agents-metric-val">{completedCount}</div>
                                    <div className="ai-agents-metric-label">Execuções realizadas</div>
                                </div>
                            </div>

                            <div className="ai-agents-card-bottom-row">
                                <div className="ai-agents-agent-icons-list">
                                    <div className="ai-agents-agent-circle-icon agent-icon-email" title="Agente Email"><i className="fa-regular fa-envelope"></i></div>
                                    <div className="ai-agents-agent-circle-icon agent-icon-drive" title="Agente Drive"><i className="fa-solid fa-hard-drive"></i></div>
                                    <div className="ai-agents-agent-circle-icon agent-icon-erp" title="Agente ERP"><i className="fa-solid fa-database"></i></div>
                                    {proc.name.toLowerCase().includes('onboarding') && (
                                        <div className="ai-agents-agent-circle-icon agent-icon-hubspot" title="Agente HubSpot"><i className="fa-brands fa-hubspot"></i></div>
                                    )}
                                </div>
                                {awaiting > 0 ? (
                                    <div className="ai-agents-pending-action-indicator">
                                        {awaiting} aguardando você
                                    </div>
                                ) : (
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>
                                        {displayStatus}
                                    </span>
                                )}
                            </div>

                            {/* Botão de editar movido para o topo de forma alinhada */}
                            <button className="ai-agents-edit-process-btn ai-agents-process-arrow-btn" onClick={(e) => { e.stopPropagation(); handleOpenEdit(e, proc); }} title="Editar Processo" style={{ zIndex: 10 }}>
                                <i className="fa-regular fa-pen-to-square"></i>
                            </button>
                        </div>
                    );
                })}
            </div>

            <ProcessModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveProcess}
                processToEdit={processToEdit}
                showToast={showToast}
            />
        </div>
    );
};
