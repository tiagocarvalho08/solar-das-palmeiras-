import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, Input, useToast, ConfirmDialog } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Lane, CreateLaneDto } from '../api/kanbanApi';
import { GripVertical, Pencil, Trash2, ArrowLeft, Settings } from 'lucide-react';
import { DragDropContext, Draggable } from '@hello-pangea/dnd';
import { extractErrorMessage } from '../../../core/utils/error';
import { LaneAutomationConfigModal } from './LaneAutomationConfigModal';
import { StrictModeDroppable } from '../../../core/ui/StrictModeDroppable';

interface LaneListModalProps {
    isOpen: boolean;
    onClose: () => void;
    sprintId: string;
    sprintName: string;
}

export const LaneListModal: React.FC<LaneListModalProps> = ({
    isOpen,
    onClose,
    sprintId,
    sprintName,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();
    const [lanes, setLanes] = useState<Lane[]>([]);
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingLane, setEditingLane] = useState<Lane | null>(null);
    const [formData, setFormData] = useState<Partial<CreateLaneDto>>({
        name: '',
        order: 0,
    });
    const [deleteConfirm, setDeleteConfirm] = useState<Lane | null>(null);
    const [automationLane, setAutomationLane] = useState<Lane | null>(null);

    const loadLanes = useCallback(async () => {
        setLoading(true);
        try {
            const data = await kanbanApi.getLanesBySprintId(sprintId);
            setLanes(data.sort((a, b) => a.order - b.order));
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        } finally {
            setLoading(false);
        }
    }, [sprintId, t, showError]);

    useEffect(() => {
        if (isOpen && sprintId) {
            loadLanes();
        }
    }, [isOpen, sprintId, loadLanes]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingLane) {
                await kanbanApi.updateLane(editingLane.id, formData);
                success(t('kanban:lane.updateSuccess'));
            } else {
                const newOrder = lanes.length > 0 ? Math.max(...lanes.map(l => l.order)) + 1 : 1;
                await kanbanApi.createLane(sprintId, { ...formData, order: newOrder } as CreateLaneDto);
                success(t('kanban:lane.createSuccess'));
            }
            setShowForm(false);
            setEditingLane(null);
            resetForm();
            loadLanes();
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        }
    };

    const handleEdit = (lane: Lane) => {
        if (lane.isBacklog) {
            showError(t('kanban:lane.cannotDeleteBacklog'));
            return;
        }
        setEditingLane(lane);
        setFormData({
            name: lane.name,
            order: lane.order,
        });
        setShowForm(true);
    };

    const handleDelete = async () => {
        if (!deleteConfirm) return;
        try {
            await kanbanApi.deleteLane(deleteConfirm.id);
            success(t('kanban:lane.deleteSuccess'));
            setDeleteConfirm(null);
            loadLanes();
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            order: 0,
        });
    };

    const handleDragEnd = async (result: any) => {
        const { destination, source } = result;

        // Dropped outside the list
        if (!destination) return;

        // No change
        if (destination.index === source.index) return;

        // Reorder lanes locally
        const reorderedLanes = Array.from(lanes);
        const [movedLane] = reorderedLanes.splice(source.index, 1);
        reorderedLanes.splice(destination.index, 0, movedLane);

        // Update local state immediately for responsive UI
        setLanes(reorderedLanes);

        // Persist to backend
        try {
            const lanesPayload = reorderedLanes.map((lane, index) => ({ id: lane.id, order: index }));
            await kanbanApi.reorderLanes(sprintId, lanesPayload);
            success(t('kanban:lane.reorderSuccess'));
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
            // Revert on error
            loadLanes();
        }
    };

    return (
        <>
            <Modal isOpen={isOpen} onClose={onClose} title={`${t('kanban:lane.title')} - ${sprintName}`} size="lg" disableAnimation={true}>
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <Button variant="ghost" onClick={onClose}>
                            <ArrowLeft size={16} className="mr-2" />
                            {t('common:back')}
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                resetForm();
                                setEditingLane(null);
                                setShowForm(true);
                            }}
                        >
                            {t('kanban:lane.new')}
                        </Button>
                    </div>

                    {showForm && (
                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 p-4 border rounded shadow-sm"
                            style={{
                                backgroundColor: 'var(--input-bg-color)',
                                borderColor: 'var(--primary-color)40',
                            }}
                        >
                            <div>
                                <Input
                                    label={t('kanban:lane.name')}
                                    value={formData.name}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder={t('kanban:lane.namePlaceholder')}
                                    required
                                />
                            </div>
                            <div className="flex gap-2 justify-end">
                                <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>
                                    {t('common:cancel')}
                                </Button>
                                <Button variant="primary" type="submit">
                                    {editingLane ? t('common:save') : t('common:create')}
                                </Button>
                            </div>
                        </form>
                    )}

                    {loading ? (
                        <div className="text-center py-4">{t('common:loading')}</div>
                    ) : lanes.length === 0 ? (
                        <div className="text-center py-8 opacity-50" style={{ color: 'var(--text-secondary)' }}>{t('kanban:lane.noLanes')}</div>
                    ) : (
                        <DragDropContext onDragEnd={handleDragEnd}>
                            <StrictModeDroppable droppableId="lanes-list">
                                {(provided) => (
                                    <div
                                        {...provided.droppableProps}
                                        ref={provided.innerRef}
                                        className="space-y-2"
                                    >
                                        {lanes.map((lane, index) => (
                                            <Draggable key={lane.id} draggableId={lane.id} index={index}>
                                                {(provided, snapshot) => (
                                                    <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        className={`flex items-center justify-between p-4 border rounded transition-all shadow-sm ${snapshot.isDragging ? 'scale-[1.02] shadow-lg' : ''}`}
                                                        style={{
                                                            ...provided.draggableProps.style,
                                                            backgroundColor: snapshot.isDragging ? 'var(--input-bg-color)' : (lane.isBacklog ? 'var(--primary-color)10' : 'var(--input-bg-color)'),
                                                            borderColor: snapshot.isDragging ? 'var(--primary-color)' : (lane.isBacklog ? 'var(--primary-color)40' : 'var(--tertiary-color)'),
                                                            color: 'var(--text-main)',
                                                        }}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div
                                                                {...provided.dragHandleProps}
                                                                className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-black/5"
                                                            >
                                                                <GripVertical size={16} style={{ color: 'var(--text-secondary)' }} />
                                                            </div>
                                                            <div>
                                                                <span className="font-medium" style={{ color: 'var(--text-main)' }}>{lane.name}</span>
                                                                {lane.isBacklog && (
                                                                    <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-blue-500 text-white">
                                                                        {t('kanban:lane.backlog')}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {!lane.isBacklog && (
                                                            <div className="flex gap-2">
                                                                <Button variant="secondary" size="sm" onClick={() => setAutomationLane(lane)} title={t('kanban:automation.title')}>
                                                                    <Settings size={14} />
                                                                </Button>
                                                                <Button variant="secondary" size="sm" onClick={() => handleEdit(lane)}>
                                                                    <Pencil size={14} />
                                                                </Button>
                                                                <Button variant="danger" size="sm" onClick={() => setDeleteConfirm(lane)}>
                                                                    <Trash2 size={14} />
                                                                </Button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))}
                                        {provided.placeholder}
                                    </div>
                                )}
                            </StrictModeDroppable>
                        </DragDropContext>
                    )}
                </div>
            </Modal>

            <ConfirmDialog
                isOpen={!!deleteConfirm}
                title={t('kanban:lane.deleteTitle')}
                description={t('kanban:lane.deleteMessage', { name: deleteConfirm?.name }) || ''}
                confirmLabel={t('common:delete')}
                cancelLabel={t('common:cancel')}
                variant="danger"
                onConfirm={handleDelete}
                onCancel={() => setDeleteConfirm(null)}
            />

            {automationLane && (
                <LaneAutomationConfigModal
                    isOpen={!!automationLane}
                    onClose={() => setAutomationLane(null)}
                    laneId={automationLane.id}
                    laneName={automationLane.name}
                />
            )}
        </>
    );
};
