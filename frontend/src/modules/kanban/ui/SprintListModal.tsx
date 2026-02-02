import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Modal, Button, Input, TextArea, useToast, ConfirmDialog } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Sprint, CreateSprintDto } from '../api/kanbanApi';
import { LaneListModal } from './LaneListModal';
import { LogIn } from 'lucide-react';

interface SprintListModalProps {
    isOpen: boolean;
    onClose: () => void;
    squadId: string;
    squadName: string;
}

export const SprintListModal: React.FC<SprintListModalProps> = ({
    isOpen,
    onClose,
    squadId,
    squadName,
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
        startDate: '',
        endDate: '',
        copyLanesFromPrevious: true,
    });
    const [deleteConfirm, setDeleteConfirm] = useState<Sprint | null>(null);
    const [closeConfirm, setCloseConfirm] = useState<Sprint | null>(null);
    const [migrateCards, setMigrateCards] = useState(false);
    const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null);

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
        }
    }, [isOpen, squadId, loadSprints]);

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
            await kanbanApi.closeSprint(closeConfirm.id, { migrateCards });
            success(t('kanban:sprint.closeSuccess'));
            setCloseConfirm(null);
            setMigrateCards(false);
            loadSprints();
        } catch (error) {
            showError(t('common:error.saving'));
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            goal: '',
            startDate: '',
            endDate: '',
            copyLanesFromPrevious: true,
        });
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
                                    <label className="block text-sm font-medium mb-1">{t('kanban:sprint.startDate')}</label>
                                    <input
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, startDate: e.target.value })}
                                        className="w-full px-3 py-2 border rounded"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">{t('kanban:sprint.endDate')}</label>
                                    <input
                                        type="date"
                                        value={formData.endDate}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, endDate: e.target.value })}
                                        className="w-full px-3 py-2 border rounded"
                                        required
                                    />
                                </div>
                            </div>
                            {!editingSprint && (
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="copyLanes"
                                        checked={formData.copyLanesFromPrevious}
                                        onChange={(e) => setFormData({ ...formData, copyLanesFromPrevious: e.target.checked })}
                                    />
                                    <label htmlFor="copyLanes" className="text-sm">{t('kanban:sprint.copyLanes')}</label>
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
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => {
                            setCloseConfirm(null);
                            setMigrateCards(false);
                        }}>
                            {t('common:cancel')}
                        </Button>
                        <Button variant="danger" onClick={handleCloseSprint}>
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

