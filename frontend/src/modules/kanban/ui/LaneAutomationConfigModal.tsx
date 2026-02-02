import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../core/ui/Modal';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { useToast } from '../../../core/ui';
import { extractErrorMessage } from '../../../core/utils/error';
import { kanbanApi, AutomationType } from '../api/kanbanApi';
import type { LaneAutomation, CreateLaneAutomationDto } from '../api/kanbanApi';
import { Trash2, Plus, Zap, Bell, Bot } from 'lucide-react';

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

    const handleCreate = async () => {
        if (!selectedType) return;

        try {
            const dto: CreateLaneAutomationDto = {
                type: selectedType,
                config: configData
            };
            await kanbanApi.createLaneAutomation(laneId, dto);
            success(t('common:savedSuccessfully'));
            setIsCreating(false);
            setSelectedType(null);
            setConfigData({});
            fetchAutomations();
        } catch (error) {
            showError(extractErrorMessage(error, t));
        }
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
                        <label className="block text-sm font-medium text-gray-700">Target Status</label>
                        <select
                            className="w-full border rounded p-2"
                            value={configData.targetStatus || ''}
                            onChange={e => setConfigData({ ...configData, targetStatus: e.target.value })}
                        >
                            <option value="">Select Status</option>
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
                        <label className="block text-sm font-medium text-gray-700">Message Template</label>
                        <p className="text-xs text-gray-500">Variables: $cardTitle, $laneName, $sprintName, $assignee</p>
                        <Input
                            value={configData.template || ''}
                            onChange={e => setConfigData({ ...configData, template: e.target.value })}
                            placeholder="Checking card $cardTitle..."
                        />
                        <label className="block text-sm font-medium text-gray-700 mt-2">Recipients (User IDs or 'Assignee')</label>
                        {/* Simplified for MVP */}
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
                        <label className="block text-sm font-medium text-gray-700">AI Prompt (Markdown)</label>
                        <p className="text-xs text-gray-500">Variables: $cardTitle, $cardDescription</p>
                        <textarea
                            className="w-full border rounded p-2 h-32"
                            value={configData.promptTemplate || ''}
                            onChange={e => setConfigData({ ...configData, promptTemplate: e.target.value })}
                            placeholder="Analyze $cardTitle and suggest improvements..."
                        />
                        <label className="block text-sm font-medium text-gray-700">Target Field</label>
                        <select
                            className="w-full border rounded p-2"
                            value={configData.targetField || 'description'}
                            onChange={e => setConfigData({ ...configData, targetField: e.target.value })}
                        >
                            <option value="description">Description</option>
                            <option value="acceptanceCriteria">Acceptance Criteria</option>
                        </select>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Automations for ${laneName}`} size="lg">
            <div className="space-y-6">
                {!isCreating ? (
                    <>
                        <div className="flex justify-end">
                            <Button onClick={() => setIsCreating(true)} variant="primary" size="sm">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Automation
                            </Button>
                        </div>

                        {loading ? (
                            <div className="text-center py-4">Loading...</div>
                        ) : (
                            <div className="space-y-4">
                                {automations.length === 0 && (
                                    <div className="text-center text-gray-500 py-8">No automations configured.</div>
                                )}
                                {automations.map(auto => (
                                    <div key={auto.id} className="border p-4 rounded flex justify-between items-center bg-gray-50">
                                        <div className="flex items-center gap-3">
                                            {auto.type === AutomationType.STATUS_CHANGE && <Zap className="text-yellow-500" />}
                                            {auto.type === AutomationType.NOTIFICATION && <Bell className="text-blue-500" />}
                                            {auto.type === AutomationType.AI_UPDATE && <Bot className="text-purple-500" />}
                                            <div>
                                                <div className="font-medium">{auto.type}</div>
                                                <div className="text-xs text-gray-500">
                                                    {JSON.stringify(auto.config).substring(0, 50)}...
                                                </div>
                                            </div>
                                        </div>
                                        <Button onClick={() => handleDelete(auto.id)} variant="ghost" size="sm" className="text-red-500 hover:text-red-700">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="bg-gray-50 p-4 rounded-lg border">
                        <h4 className="font-medium mb-4">New Automation</h4>

                        {!selectedType ? (
                            <div className="grid grid-cols-3 gap-4">
                                <button
                                    onClick={() => setSelectedType(AutomationType.STATUS_CHANGE)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Zap className="text-yellow-500 w-8 h-8" />
                                    <span className="text-sm font-medium">Auto Status</span>
                                </button>
                                <button
                                    onClick={() => setSelectedType(AutomationType.NOTIFICATION)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Bell className="text-blue-500 w-8 h-8" />
                                    <span className="text-sm font-medium">Notification</span>
                                </button>
                                <button
                                    onClick={() => setSelectedType(AutomationType.AI_UPDATE)}
                                    className="p-4 border rounded hover:bg-white hover:shadow transition text-center flex flex-col items-center gap-2"
                                >
                                    <Bot className="text-purple-500 w-8 h-8" />
                                    <span className="text-sm font-medium">AI Agent</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="font-medium text-sm text-gray-500">Type: {selectedType}</span>
                                    <button onClick={() => { setSelectedType(null); setConfigData({}); }} className="text-xs text-blue-600 hover:underline">Change Type</button>
                                </div>

                                {renderConfigForm()}

                                <div className="flex justify-end gap-2 pt-4 border-t">
                                    <Button onClick={() => setIsCreating(false)} variant="secondary">Cancel</Button>
                                    <Button onClick={handleCreate} variant="primary">Save Automation</Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </Modal>
    );
};
