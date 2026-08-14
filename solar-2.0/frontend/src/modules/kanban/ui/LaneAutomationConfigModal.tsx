import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../core/ui/Modal';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { useToast } from '../../../core/ui';
import { extractErrorMessage } from '../../../core/utils/error';
import { kanbanApi, AutomationType } from '../api/kanbanApi';
import type { LaneAutomation, CreateLaneAutomationDto } from '../api/kanbanApi';
import { Trash2, Plus, Zap, Bell, Bot, Pencil } from 'lucide-react';

interface LaneAutomationConfigModalProps {
    isOpen: boolean;
    onClose: () => void;
    laneId: string;
    laneName: string;
}

export const LaneAutomationConfigModal: React.FC<LaneAutomationConfigModalProps> = ({ isOpen, onClose, laneId, laneName }) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();
    const [automations, setAutomations] = useState<LaneAutomation[]>([]);
    const [loading, setLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);

    // Form States
    const [selectedType, setSelectedType] = useState<AutomationType | null>(null);
    const [configData, setConfigData] = useState<any>({});

    useEffect(() => {
        if (isOpen && laneId) {
            fetchAutomations();
        }
    }, [isOpen, laneId]);

    const fetchAutomations = async () => {
        setLoading(true);
        try {
            const data = await kanbanApi.getLaneAutomations(laneId);
            setAutomations(data);
        } catch (error) {
            showError(extractErrorMessage(error, t));
        } finally {
            setLoading(false);
        }
    };

    const handleCreateOrUpdate = async () => {
        if (!selectedType) return;

        try {
            if (editingId) {
                // Update
                const dto: any = { // UpdateLaneAutomationDto
                    config: configData
                };
                await kanbanApi.updateLaneAutomation(editingId, dto);
                success(t('common:savedSuccessfully'));
            } else {
                // Create
                const dto: CreateLaneAutomationDto = {
                    type: selectedType,
                    config: configData
                };
                await kanbanApi.createLaneAutomation(laneId, dto);
                success(t('common:savedSuccessfully'));
            }

            resetForm();
            fetchAutomations();
        } catch (error) {
            showError(extractErrorMessage(error, t));
        }
    };

    const handleEdit = (auto: LaneAutomation) => {
        setEditingId(auto.id);
        setSelectedType(auto.type);
        setConfigData(auto.config || {});
        setIsCreating(true); // Re-use create form UI
    };

    const resetForm = () => {
        setIsCreating(false);
        setEditingId(null);
        setSelectedType(null);
        setConfigData({});
    };

    const handleDelete = async (id: string) => {
        if (!confirm(t('common:confirmDelete'))) return;
        try {
            await kanbanApi.deleteLaneAutomation(id);
            success(t('common:deletedSuccessfully'));
            fetchAutomations();
        } catch (error) {
            showError(extractErrorMessage(error, t));
        }
    };

    const renderConfigForm = () => {
        switch (selectedType) {
            case AutomationType.STATUS_CHANGE:
                return (
                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700">{t('kanban:automation.targetStatus')}</label>
                        <select
                            className="w-full border rounded p-2"
                            value={configData.targetStatus || ''}
                            onChange={e => setConfigData({ ...configData, targetStatus: e.target.value })}
                        >
                            <option value="">{t('kanban:automation.selectStatus')}</option>
                            <option value="TODO">To Do</option>
                            <option value="DOING">Doing</option>
                            <option value="DONE">Done</option>
                            <option value="CANCELED">Canceled</option>
                        </select>
                    </div>
                );
            case AutomationType.NOTIFICATION:
                return (
                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700">{t('kanban:automation.messageTemplate')}</label>
                        <p className="text-xs text-gray-500">{t('kanban:automation.variables')}: $cardTitle, $laneName, $sprintName, $assignee</p>
                        <Input
                            value={configData.template || ''}
                            onChange={e => setConfigData({ ...configData, template: e.target.value })}
                            placeholder="Checking card $cardTitle..."
                        />
                        <label className="block text-sm font-medium text-gray-700 mt-2">{t('kanban:automation.recipients')}</label>
                        <Input
                            value={configData.recipients ? configData.recipients.join(',') : ''}
                            onChange={e => setConfigData({ ...configData, recipients: e.target.value.split(',') })}
                            placeholder="assignee, reporter"
                        />
                    </div>
                );
            case AutomationType.AI_UPDATE:
                return (
                    <div className="space-y-4">
                        <label className="block text-sm font-medium text-gray-700">{t('kanban:automation.aiPrompt')}</label>
                        <p className="text-xs text-gray-500">{t('kanban:automation.variables')}: $cardTitle, $cardDescription</p>
                        <textarea
                            className="w-full border rounded p-2 h-32"
                            value={configData.promptTemplate || ''}
                            onChange={e => setConfigData({ ...configData, promptTemplate: e.target.value })}
                            placeholder="Analyze $cardTitle and suggest improvements..."
                        />
                        <label className="block text-sm font-medium text-gray-700">{t('kanban:automation.targetField')}</label>
                        <select
                            className="w-full border rounded p-2"
                            value={configData.targetField || 'chat'}
                            onChange={e => setConfigData({ ...configData, targetField: e.target.value })}
                        >
                            <option value="chat">{t('kanban:automation.chat')}</option>
                            <option value="description">{t('kanban:automation.description')}</option>
                            <option value="acceptanceCriteria">{t('kanban:automation.acceptanceCriteria')}</option>
                            <option value="newCards">{t('kanban:automation.newCards')}</option>
                        </select>

                        {/* Show instructions when newCards is selected */}
                        {configData.targetField === 'newCards' && (
                            <div
                                className="border rounded-lg p-4 space-y-2 shadow-inner"
                                style={{
                                    backgroundColor: 'var(--primary-color)05',
                                    borderColor: 'var(--primary-color)20',
                                }}
                            >
                                <p className="text-sm font-medium" style={{ color: 'var(--primary-color)' }}>{t('kanban:automation.newCardsTitle')}</p>
                                <p className="text-xs opacity-80" style={{ color: 'var(--text-secondary)' }}>{t('kanban:automation.newCardsDescription')}</p>
                                <div
                                    className="text-xs p-2 rounded border font-mono overflow-x-auto"
                                    style={{
                                        backgroundColor: 'var(--input-bg-color)',
                                        color: 'var(--text-main)',
                                        borderColor: 'var(--tertiary-color)',
                                    }}
                                >
                                    {`{
  "cards": [
    {
      "title": "Card title",
      "type": "Type name",
      "lane": "Lane name",
      "description": "Description",
      "comments": ["Comment 1"],
      "status": "TODO",
      "points": 3,
      "isCommunity": false
    }
  ]
}`}
                                </div>
                            </div>
                        )}
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={t('kanban:automation.title', { name: laneName })} size="lg">
            <div className="space-y-6">
                {!isCreating ? (
                    <>
                        <div className="flex justify-end">
                            <Button onClick={() => { resetForm(); setIsCreating(true); }} variant="primary" size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                {t('kanban:automation.add')}
                            </Button>
                        </div>

                        {loading ? (
                            <div className="text-center py-4">{t('common:loading')}</div>
                        ) : (
                            <div className="space-y-4">
                                {automations.length === 0 && (
                                    <div className="text-center text-gray-500 py-8">{t('kanban:automation.noAutomations')}</div>
                                )}
                                {automations.map(auto => (
                                    <div
                                        key={auto.id}
                                        className="border p-4 rounded flex justify-between items-center shadow-sm"
                                        style={{
                                            backgroundColor: 'var(--input-bg-color)',
                                            borderColor: 'var(--tertiary-color)',
                                        }}
                                    >
                                        <div className="flex items-center gap-3">
                                            {auto.type === AutomationType.STATUS_CHANGE && <Zap className="text-yellow-500" />}
                                            {auto.type === AutomationType.NOTIFICATION && <Bell className="text-blue-500" />}
                                            {auto.type === AutomationType.AI_UPDATE && <Bot className="text-purple-500" />}
                                            <div>
                                                <div className="font-medium">
                                                    {auto.type === AutomationType.STATUS_CHANGE && t('kanban:automation.autoStatus')}
                                                    {auto.type === AutomationType.NOTIFICATION && t('kanban:automation.notification')}
                                                    {auto.type === AutomationType.AI_UPDATE && t('kanban:automation.aiAgent')}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {JSON.stringify(auto.config).substring(0, 50)}...
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button onClick={() => handleEdit(auto)} variant="ghost" size="sm" className="text-blue-500 hover:text-blue-700">
                                                <Pencil className="w-4 h-4" />
                                            </Button>
                                            <Button onClick={() => handleDelete(auto.id)} variant="ghost" size="sm" className="text-red-500 hover:text-red-700">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div
                        className="p-4 rounded-lg border shadow-sm"
                        style={{
                            backgroundColor: 'var(--input-bg-color)',
                            borderColor: 'var(--primary-color)40',
                        }}
                    >
                        <h4 className="font-medium mb-4">{editingId ? t('common:edit') : t('kanban:automation.new')}</h4>

                        {!selectedType ? (
                            <div className="grid grid-cols-3 gap-4">
                                <button
                                    onClick={() => setSelectedType(AutomationType.STATUS_CHANGE)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Zap className="text-yellow-500 w-8 h-8" />
                                    <span className="text-sm font-medium">{t('kanban:automation.autoStatus')}</span>
                                </button>
                                <button
                                    onClick={() => setSelectedType(AutomationType.NOTIFICATION)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Bell className="text-blue-500 w-8 h-8" />
                                    <span className="text-sm font-medium">{t('kanban:automation.notification')}</span>
                                </button>
                                <button
                                    onClick={() => setSelectedType(AutomationType.AI_UPDATE)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Bot className="text-purple-500 w-8 h-8" />
                                    <span className="text-sm font-medium">{t('kanban:automation.aiAgent')}</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-sm opacity-70" style={{ color: 'var(--text-secondary)' }}>
                                        {t('kanban:automation.type')}: {' '}
                                        <span style={{ color: 'var(--text-main)' }}>
                                            {selectedType === AutomationType.STATUS_CHANGE && t('kanban:automation.autoStatus')}
                                            {selectedType === AutomationType.NOTIFICATION && t('kanban:automation.notification')}
                                            {selectedType === AutomationType.AI_UPDATE && t('kanban:automation.aiAgent')}
                                        </span>
                                    </span>
                                    <button
                                        onClick={() => { setSelectedType(null); setConfigData({}); }}
                                        className="text-xs hover:underline"
                                        style={{ color: 'var(--primary-color)' }}
                                    >
                                        {t('kanban:automation.changeType')}
                                    </button>
                                </div>

                                {renderConfigForm()}

                                <div className="flex justify-end gap-2 pt-4 border-t">
                                    <Button onClick={resetForm} variant="secondary">{t('common:cancel')}</Button>
                                    <Button onClick={handleCreateOrUpdate} variant="primary">{t('kanban:automation.save')}</Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
};
