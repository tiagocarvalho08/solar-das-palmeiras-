import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, Input, TextArea, useToast, ConfirmDialog, DatePicker } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Sprint, CreateSprintDto } from '../api/kanbanApi';
import { LaneListModal } from './LaneListModal';
import { LogIn } from 'lucide-react';

interface SprintListModalProps {
    isOpen: boolean;
    onClose: () => void;
    squadId: string;
    squadName: string;
    initialShowForm?: boolean;
    sprintToClose?: Sprint | null;
    currentSprintId?: string;
}

export const SprintListModal: React.FC<SprintListModalProps> = ({
    isOpen,
    onClose,
    squadId,
    squadName,
    initialShowForm,
    sprintToClose,
    currentSprintId,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const navigate = useNavigate();
    const { success, error: showError } = useToast();
    const [sprints, setSprints] = useState<Sprint[]>([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingSprint, setEditingSprint] = useState<Sprint | null>(null);
    const [formData, setFormData] = useState<Partial<CreateSprintDto>>({
        name: '',
        goal: '',
        startDate: undefined,
        endDate: undefined,
        copyLanesFromPrevious: true,
        copyLanesFromSprintId: currentSprintId,
    });
    const [deleteConfirm, setDeleteConfirm] = useState<Sprint | null>(null);
    const [closeConfirm, setCloseConfirm] = useState<Sprint | null>(null);
    const [migrateCards, setMigrateCards] = useState(false);
    const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null);
    const [targetSprintId, setTargetSprintId] = useState<string>('');

    const resetForm = useCallback(() => {
        setFormData({
            name: '',
            goal: '',
            startDate: '',
            endDate: '',
            copyLanesFromPrevious: true,
            copyLanesFromSprintId: currentSprintId,
        });
    }, [currentSprintId]);

    const loadSprints = useCallback(async () => {
        setLoading(true);
        try {
            const data = await kanbanApi.getSprintsBySquadId(squadId);
            setSprints(data);
        } catch (error) {
            showError(t('common:error.loading'));
        } finally {
            setLoading(false);
        }
    }, [squadId, t, showError]);

    useEffect(() => {
        if (isOpen && squadId) {
            loadSprints();
            if (initialShowForm) {
                resetForm();
                setShowForm(true);
            }
            if (sprintToClose) {
                setCloseConfirm(sprintToClose);
            }
        }
    }, [isOpen, squadId, loadSprints, initialShowForm, sprintToClose]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingSprint) {
                await kanbanApi.updateSprint(editingSprint.id, formData);
                success(t('kanban:sprint.updateSuccess'));
            } else {
                await kanbanApi.createSprint(squadId, formData as CreateSprintDto);
                success(t('kanban:sprint.createSuccess'));
            }
            setShowForm(false);
            setEditingSprint(null);
            resetForm();
            loadSprints();
        } catch (error) {
            showError(t('common:error.saving'));
        }
    };

    const handleEdit = (sprint: Sprint) => {
        setEditingSprint(sprint);
        setFormData({
            name: sprint.name,
            goal: sprint.goal || '',
            startDate: sprint.startDate.split('T')[0],
            endDate: sprint.endDate.split('T')[0],
        });
        setShowForm(true);
    };

    const handleDelete = async () => {
        if (!deleteConfirm) return;
        try {
            await kanbanApi.deleteSprint(deleteConfirm.id);
            success(t('kanban:sprint.deleteSuccess'));
            setDeleteConfirm(null);
            loadSprints();
        } catch (error) {
            showError(t('common:error.deleting'));
        }
    };

    const handleActivate = async (sprint: Sprint) => {
        try {
            await kanbanApi.activateSprint(sprint.id);
            success(t('kanban:sprint.activateSuccess'));
            loadSprints();
        } catch (error) {
            showError(t('common:error.saving'));
        }
    };

    const handleCloseSprint = async () => {
        if (!closeConfirm) return;
        try {
            await kanbanApi.closeSprint(closeConfirm.id, {
                migrateCards,
                targetSprintId: migrateCards ? targetSprintId : undefined
            });
            success(t('kanban:sprint.closeSuccess'));
            setCloseConfirm(null);
            setMigrateCards(false);
            setTargetSprintId('');
            loadSprints();
        } catch (error) {
            showError(t('common:error.saving'));
        }
    };


    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('pt-BR');
    };

    const getStatusBadge = (sprint: Sprint) => {
        if (sprint.status === 'closed') {
            return <span className="px-2 py-1 text-xs rounded-full bg-gray-500 text-white">{t('kanban:sprint.closed')}</span>;
        }
        if (sprint.isActive) {
            return <span className="px-2 py-1 text-xs rounded-full bg-green-500 text-white">{t('kanban:sprint.active')}</span>;
        }
        return <span className="px-2 py-1 text-xs rounded-full bg-blue-500 text-white">{t('kanban:sprint.open')}</span>;
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={`${t('kanban:sprint.title')} - ${squadName}`} size="lg">
                <div className="space-y-4">
                    <div className="flex justify-end">
                        <Button
                            variant="primary"
                            onClick={() => {
                                resetForm();
                                setEditingSprint(null);
                                setShowForm(true);
                            }}
                        >
                            {t('kanban:sprint.new')}
                        </Button>
                    </div>

                    {showForm && (
                        <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded bg-gray-50">
                            <div>
                                <Input
                                    label={t('kanban:sprint.name')}
                                    value={formData.name}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder={t('kanban:sprint.namePlaceholder')}
                                    required
                                />
                            </div>
                            <div>
                                <TextArea
                                    label={t('kanban:sprint.goal')}
                                    value={formData.goal}
                                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, goal: e.target.value })}
                                    placeholder={t('kanban:sprint.goalPlaceholder')}
                                    rows={2}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <DatePicker
                                        label={t('kanban:sprint.startDate')}
                                        value={formData.startDate ? new Date(formData.startDate) : undefined}
                                        onChange={(date) => setFormData({ ...formData, startDate: date })}
                                    />
                                </div>
                                <div>
                                    <DatePicker
                                        label={t('kanban:sprint.endDate')}
                                        value={formData.endDate ? new Date(formData.endDate) : undefined}
                                        onChange={(date) => setFormData({ ...formData, endDate: date })}
                                    />
                                </div>
                            </div>
                            {!editingSprint && (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            id="copyLanes"
                                            checked={formData.copyLanesFromPrevious}
                                            onChange={(e) => setFormData({ ...formData, copyLanesFromPrevious: e.target.checked })}
                                        />
                                        <label htmlFor="copyLanes" className="text-sm font-medium">{t('kanban:sprint.copyLanes')}</label>
                                    </div>

                                    {formData.copyLanesFromPrevious && (
                                        <div className="ml-5 flex flex-col gap-1">
                                            <span className="text-[10px] uppercase font-bold text-gray-400">{t('kanban:sprint.copyFromLabel')}</span>
                                            <select
                                                className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium"
                                                value={formData.copyLanesFromSprintId || ''}
                                                onChange={(e) => setFormData({ ...formData, copyLanesFromSprintId: e.target.value })}
                                            >
                                                <option value="">{t('kanban:sprint.previousLabel')}</option>
                                                {sprints.map(s => (
                                                    <option key={s.id} value={s.id}>{s.name} ({t(`kanban:sprint.${s.status}`)})</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </div>
                            )}
                            <div className="flex gap-2 justify-end">
                                <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>
                                    {t('common:cancel')}
                                </Button>
                                <Button variant="primary" type="submit">
                                    {editingSprint ? t('common:save') : t('common:create')}
                                </Button>
                            </div>
                        </form>
                    )}

                    {loading ? (
                        <div className="text-center py-4">{t('common:loading')}</div>
                    ) : sprints.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">{t('kanban:sprint.noSprints')}</div>
                    ) : (
                        <div className="space-y-2">
                            {sprints.map((sprint) => (
                                <div
                                    key={sprint.id}
                                    className="flex items-center justify-between p-4 border rounded hover:bg-gray-50"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">{sprint.name}</span>
                                            {getStatusBadge(sprint)}
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            {formatDate(sprint.startDate)} - {formatDate(sprint.endDate)}
                                        </div>
                                        {sprint.goal && (
                                            <div className="text-sm text-gray-600 mt-1">{sprint.goal}</div>
                                        )}
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            onClick={() => navigate(`/kanban/board/${sprint.id}`)}
                                        >
                                            <LogIn size={14} className="mr-1" />
                                            {t('kanban:sprint.enter')}
                                        </Button>

                                        {sprint.status !== 'closed' && !sprint.isActive && (
                                            <Button variant="secondary" size="sm" onClick={() => handleActivate(sprint)}>
                                                {t('kanban:sprint.activate')}
                                            </Button>
                                        )}
                                        {sprint.status !== 'closed' && sprint.isActive && (
                                            <Button variant="danger" size="sm" onClick={() => setCloseConfirm(sprint)}>
                                                {t('kanban:sprint.close')}
                                            </Button>
                                        )}
                                        {sprint.status !== 'closed' && (
                                            <Button variant="secondary" size="sm" onClick={() => handleEdit(sprint)}>
                                                {t('common:edit')}
                                            </Button>
                                        )}
                                        <Button variant="danger" size="sm" onClick={() => setDeleteConfirm(sprint)}>
                                            {t('common:delete')}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title={t('kanban:sprint.deleteTitle')}
                description={t('kanban:sprint.deleteMessage', { name: deleteConfirm?.name }) || ''}
                confirmLabel={t('common:delete')}
                cancelLabel={t('common:cancel')}
                variant="danger"
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirm(null)}
            />

            {/* Close Sprint Confirmation */}
            <Modal
                isOpen={!!closeConfirm}
                onClose={() => {
                    setCloseConfirm(null);
                    setMigrateCards(false);
                }}
                title={t('kanban:sprint.closeTitle')}
                size="sm"
            >
                <div className="space-y-6">
                    <p className="text-gray-600">{t('kanban:sprint.closeMessage', { name: closeConfirm?.name })}</p>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="migrateCards"
                            checked={migrateCards}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMigrateCards(e.target.checked)}
                        />
                        <label htmlFor="migrateCards" className="text-sm">
                            {t('kanban:sprint.migrateCards')}
                        </label>
                    </div>

                    {migrateCards && (
                        <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                                {t('kanban:sprint.targetSprint')}
                            </label>
                            <select
                                className="w-full border rounded p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                value={targetSprintId}
                                onChange={(e) => setTargetSprintId(e.target.value)}
                            >
                                <option value="">{t('kanban:sprint.selectTarget')}</option>
                                {sprints
                                    .filter(s => s.id !== closeConfirm?.id && (s.isActive || s.status === 'open'))
                                    .map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} {s.isActive ? `(${t('kanban:sprint.active')})` : ''}
                                        </option>
                                    ))
                                }
                            </select>
                            {sprints.filter(s => s.id !== closeConfirm?.id && (s.isActive || s.status === 'open')).length === 0 && (
                                <p className="text-xs text-red-500 mt-1">{t('kanban:sprint.noAvailableSprint')}</p>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t">
                        <Button variant="ghost" onClick={() => {
                            setCloseConfirm(null);
                            setMigrateCards(false);
                            setTargetSprintId('');
                        }}>
                            {t('common:cancel')}
                        </Button>
                        <Button
                            variant="danger"
                            onClick={handleCloseSprint}
                            disabled={migrateCards && !targetSprintId}
                        >
                            {t('kanban:sprint.close')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {selectedSprint && (
                <LaneListModal
                    isOpen={!!selectedSprint}
                    onClose={() => setSelectedSprint(null)}
                    sprintId={selectedSprint.id}
                    sprintName={selectedSprint.name}
                />
            )}
        </>
    );
};

