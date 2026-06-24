import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

interface StepData {
    id?: string;
    name: string;
    description: string;
    prompt: string;
    order: number;
}

interface ProcessModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (processData: any) => void;
    processToEdit?: any;
}

export const ProcessModal: React.FC<ProcessModalProps> = ({
    isOpen,
    onClose,
    onSave,
    processToEdit
}) => {
    const { t } = useTranslation('ai_agents');
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState('');
    const [status, setStatus] = useState('Ativo');
    const [steps, setSteps] = useState<StepData[]>([]);
    const [editingStepIndex, setEditingStepIndex] = useState<number | null>(null);

    // Estados locais para adicionar etapa
    const [stepName, setStepName] = useState('');
    const [stepDesc, setStepDesc] = useState('');
    const [stepPrompt, setStepPrompt] = useState('');
    const [stepIsManual, setStepIsManual] = useState(false);

    useEffect(() => {
        if (processToEdit) {
            setName(processToEdit.name || '');
            setDescription(processToEdit.description || '');
            if (processToEdit.startDate) {
                setStartDate(new Date(processToEdit.startDate).toISOString().split('T')[0]);
            }
            if (processToEdit.endDate) {
                setEndDate(new Date(processToEdit.endDate).toISOString().split('T')[0]);
            } else {
                setEndDate('');
            }
            setStatus(processToEdit.status || 'Ativo');
            setSteps(processToEdit.steps ? [...processToEdit.steps].sort((a, b) => a.order - b.order) : []);
        } else {
            setName('');
            setDescription('');
            setStartDate(new Date().toISOString().split('T')[0]);
            setEndDate('');
            setStatus('Ativo');
            setSteps([]);
        }
        setEditingStepIndex(null);
    }, [processToEdit, isOpen]);

    if (!isOpen) return null;

    const handleAddStep = () => {
        if (!stepName || (!stepIsManual && !stepPrompt)) {
            alert('Nome da etapa e Prompt são obrigatórios.');
            return;
        }
        const newStep: StepData = {
            name: stepName,
            description: stepDesc,
            prompt: stepIsManual ? 'MANUAL' : stepPrompt,
            order: steps.length
        };
        setSteps([...steps, newStep]);
        setStepName('');
        setStepDesc('');
        setStepPrompt('');
        setStepIsManual(false);
    };

    const handleRemoveStep = (index: number) => {
        const updated = steps.filter((_, i) => i !== index).map((s, idx) => ({ ...s, order: idx }));
        setSteps(updated);
        if (editingStepIndex === index) {
            setEditingStepIndex(null);
        } else if (editingStepIndex !== null && editingStepIndex > index) {
            setEditingStepIndex(editingStepIndex - 1);
        }
    };

    const handleUpdateStepField = (index: number, field: keyof StepData, value: string) => {
        const updated = [...steps];
        updated[index] = {
            ...updated[index],
            [field]: value
        };
        setSteps(updated);
    };

    // Reordenamento Drag & Drop simples
    const handleDragStart = (e: React.DragEvent, index: number) => {
        e.dataTransfer.setData('text/plain', index.toString());
    };

    const handleDrop = (e: React.DragEvent, targetIndex: number) => {
        const sourceIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (sourceIndex === targetIndex) return;

        const updated = [...steps];
        const [movedItem] = updated.splice(sourceIndex, 1);
        updated.splice(targetIndex, 0, movedItem);

        // Atualizar ordens
        const reordered = updated.map((item, idx) => ({ ...item, order: idx }));
        setSteps(reordered);
    };

    const handleSave = () => {
        if (!name || !startDate) {
            alert('Nome do processo e Data de Início são obrigatórios.');
            return;
        }
        onSave({
            id: processToEdit?.id,
            name,
            description,
            startDate,
            endDate: endDate || null,
            status,
            steps
        });
    };

    return (
        <div className="ai-agents-modal-mask">
            <div className="ai-agents-modal-container">
                <div className="ai-agents-modal-header-row">
                    <h3>{processToEdit ? t('processes.editProcess') : t('processes.newProcess')}</h3>
                    <button className="ai-agents-chat-panel-close-btn" onClick={onClose}>
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
                <div className="ai-agents-modal-content-area">
                    <div className="ai-agents-form-input-group">
                        <label>{t('processes.name')} *</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ex: Renovação de Certificado Digital"
                        />
                    </div>
                    <div className="ai-agents-form-input-group">
                        <label>{t('processes.description')}</label>
                        <textarea
                            rows={2}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Finalidade do processo..."
                        />
                    </div>
                    <div className="ai-agents-form-row-2col">
                        <div className="ai-agents-form-input-group">
                            <label>{t('processes.startDate')} *</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                        <div className="ai-agents-form-input-group">
                            <label>{t('processes.endDate')}</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="ai-agents-form-row-2col">
                        <div className="ai-agents-form-input-group">
                            <label>{t('processes.status')} *</label>
                            <select value={status} onChange={(e) => setStatus(e.target.value)}>
                                <option value="Ativo">Ativo</option>
                                <option value="Pausado">Pausado</option>
                            </select>
                        </div>
                    </div>

                    {/* Divisor de Etapas */}
                    <div className="ai-agents-modal-section-divider">
                        <span>{t('processes.stages')}</span>
                    </div>

                    {/* Drag and Drop de etapas */}
                    <div className="ai-agents-drag-drop-list">
                        {steps.map((step, index) => (
                            <div
                                key={index}
                                className="ai-agents-drag-drop-item"
                                draggable={editingStepIndex !== index}
                                onDragStart={(e) => handleDragStart(e, index)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleDrop(e, index)}
                                style={{ flexWrap: 'wrap' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '10px' }}>
                                    <i className="fa-solid fa-grip-vertical ai-agents-drag-icon-handle" style={{ cursor: 'grab' }}></i>
                                    <div className="ai-agents-drag-item-info">
                                        <div className="ai-agents-drag-item-name">{step.name}</div>
                                        <div className="ai-agents-drag-item-description">{step.description || 'Sem descrição'}</div>
                                    </div>
                                    <button 
                                        type="button" 
                                        className="ai-agents-drag-item-edit-btn" 
                                        onClick={() => setEditingStepIndex(editingStepIndex === index ? null : index)}
                                        style={{ background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', padding: '4px', borderRadius: '4px' }}
                                    >
                                        <i className="fa-regular fa-pen-to-square"></i>
                                    </button>
                                    <button 
                                        type="button" 
                                        className="ai-agents-drag-item-delete" 
                                        onClick={() => handleRemoveStep(index)}
                                    >
                                        <i className="fa-regular fa-trash-can"></i>
                                    </button>
                                </div>

                                {editingStepIndex === index && (
                                    <div 
                                        className="ai-agents-inline-step-edit-form" 
                                        style={{ width: '100%', padding: '12px', background: '#f3f4f6', borderRadius: '6px', border: '1px solid #e5e7eb', marginTop: '8px', cursor: 'default' }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <h5 style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '8px', color: 'var(--text-gray)' }}>Editar Detalhes da Etapa</h5>
                                        <div className="ai-agents-form-input-group" style={{ marginBottom: '8px' }}>
                                            <label style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-gray)' }}>Nome da Etapa *</label>
                                            <input
                                                type="text"
                                                value={step.name}
                                                onChange={(e) => handleUpdateStepField(index, 'name', e.target.value)}
                                                style={{ width: '100%', padding: '6px 10px', fontSize: '0.775rem', border: '1px solid #d1d5db', borderRadius: '4px', outline: 'none' }}
                                            />
                                        </div>
                                        <div className="ai-agents-form-input-group" style={{ marginBottom: '8px' }}>
                                            <label style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-gray)' }}>Descrição da Etapa</label>
                                            <input
                                                type="text"
                                                value={step.description || ''}
                                                onChange={(e) => handleUpdateStepField(index, 'description', e.target.value)}
                                                style={{ width: '100%', padding: '6px 10px', fontSize: '0.775rem', border: '1px solid #d1d5db', borderRadius: '4px', outline: 'none' }}
                                            />
                                        </div>
                                         <div className="ai-agents-form-input-group" style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                             <input
                                                 type="checkbox"
                                                 id={`edit-step-manual-${index}`}
                                                 checked={step.prompt === 'MANUAL'}
                                                 onChange={(e) => {
                                                     handleUpdateStepField(index, 'prompt', e.target.checked ? 'MANUAL' : '');
                                                 }}
                                                 style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                                             />
                                             <label htmlFor={`edit-step-manual-${index}`} style={{ fontSize: '0.725rem', fontWeight: 600, color: 'var(--text-gray)', margin: 0, cursor: 'pointer' }}>Etapa 100% Manual</label>
                                         </div>
                                         {step.prompt !== 'MANUAL' && (
                                             <div className="ai-agents-form-input-group" style={{ marginBottom: '8px' }}>
                                                 <label style={{ fontSize: '0.7rem', fontWeight: 500, color: 'var(--text-gray)' }}>Instruções do Prompt *</label>
                                                 <textarea
                                                     rows={3}
                                                     value={step.prompt}
                                                     onChange={(e) => handleUpdateStepField(index, 'prompt', e.target.value)}
                                                     style={{ width: '100%', padding: '6px 10px', fontSize: '0.775rem', border: '1px solid #d1d5db', borderRadius: '4px', outline: 'none', fontFamily: 'monospace' }}
                                                 />
                                             </div>
                                         )}
                                        <button 
                                            type="button" 
                                            className="ai-agents-btn-action ai-agents-btn-action-primary" 
                                            onClick={() => setEditingStepIndex(null)}
                                            style={{ width: '100%', justifyContent: 'center', marginTop: '6px', fontSize: '0.7rem', padding: '4px 8px' }}
                                        >
                                            Concluir Edição
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Formulário rápido para adicionar etapa */}
                    <div style={{ marginTop: '16px', padding: '12px', background: '#f9fafb', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                        <h4 style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '8px' }}>Adicionar Nova Etapa</h4>
                        <div className="ai-agents-form-input-group">
                            <label>Nome da Etapa</label>
                            <input
                                type="text"
                                value={stepName}
                                onChange={(e) => setStepName(e.target.value)}
                                placeholder="Ex: Detecção automática no ERP"
                            />
                        </div>
                        <div className="ai-agents-form-input-group">
                            <label>Descrição da Etapa</label>
                            <input
                                type="text"
                                value={stepDesc}
                                onChange={(e) => setStepDesc(e.target.value)}
                                placeholder="Opcional"
                            />
                        </div>
                        <div className="ai-agents-form-input-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                             <input
                                                 type="checkbox"
                                                 id="new-step-manual"
                                                 checked={stepIsManual}
                                                 onChange={(e) => setStepIsManual(e.target.checked)}
                                                 style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                                             />
                                             <label htmlFor="new-step-manual" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-gray)', margin: 0, cursor: 'pointer' }}>Etapa 100% Manual</label>
                                         </div>
                                         {!stepIsManual && (
                                             <div className="ai-agents-form-input-group">
                                                 <label>{t('processes.prompt')} (Instruções para o Agente de IA) *</label>
                                                 <textarea
                                                     rows={2}
                                                     value={stepPrompt}
                                                     onChange={(e) => setStepPrompt(e.target.value)}
                                                     placeholder="Instrua a IA sobre o que fazer e quais ferramentas chamar..."
                                                 />
                                             </div>
                                         )}
                        <button
                            type="button"
                            className="ai-agents-btn-action ai-agents-btn-action-primary"
                            onClick={handleAddStep}
                            style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
                        >
                            <i className="fa-solid fa-plus"></i> Inserir Etapa no Fluxo
                        </button>
                    </div>
                </div>
                <div className="ai-agents-modal-footer-row">
                    <button className="ai-agents-btn-action ai-agents-btn-action-outline" onClick={onClose}>
                        {t('processes.cancel')}
                    </button>
                    <button className="ai-agents-btn-action ai-agents-btn-action-primary" onClick={handleSave}>
                        {t('processes.save')}
                    </button>
                </div>
            </div>
        </div>
    );
};
