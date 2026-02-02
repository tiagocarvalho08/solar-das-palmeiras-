import React, { useState } from 'react';
import { Modal, Button, Input, TextArea, useToast, DatePicker, Checkbox } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { CreateCardDto } from '../api/kanbanApi';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../../core/utils/error';

interface CardFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    laneId: string;
    laneName: string;
}

export const CardFormModal: React.FC<CardFormModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    laneId,
    laneName,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState<CreateCardDto>({
        title: '',
        description: '',
        points: 0,
        targetDate: '',
        isCommunity: false,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title.trim()) return;

        setLoading(true);
        try {
            // Remove targetDate if empty to avoid validation errors
            const payload = { ...formData };
            if (!payload.targetDate) {
                delete payload.targetDate;
            }

            await kanbanApi.createCard(laneId, payload);
            success(t('kanban:card.createSuccess'));
            onSuccess();
            onClose();
            setFormData({
                title: '',
                description: '',
                points: 0,
                targetDate: '',
                isCommunity: false,
            });
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t, {
                'Validation failed': t('common:errors.validationFailed'),
                'targetDate must be a valid ISO 8601 date string': t('kanban:card.invalidDate'),
            });
            showError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`${t('kanban:card.new')} - ${laneName}`}
            size="md"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label={t('kanban:card.titleLabel')}
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                    autoFocus
                />
                <TextArea
                    label={t('kanban:card.description')}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                />
                <div className="grid grid-cols-2 gap-4">
                    <Input
                        type="number"
                        label={t('kanban:card.points')}
                        value={formData.points}
                        onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) || 0 })}
                    />
                    <DatePicker
                        label={t('kanban:card.targetDate')}
                        value={formData.targetDate}
                        onChange={(date) => setFormData({ ...formData, targetDate: date })}
                    />
                </div>
                <Checkbox
                    label={t('kanban:card.isCommunity')}
                    checked={formData.isCommunity}
                    onChange={(e) => setFormData({ ...formData, isCommunity: e.target.checked })}
                />
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-700">
                    <Button variant="secondary" onClick={onClose} disabled={loading}>
                        {t('common:cancel')}
                    </Button>
                    <Button type="submit" variant="primary" loading={loading} disabled={!formData.title.trim()}>
                        {t('common:save')}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};
