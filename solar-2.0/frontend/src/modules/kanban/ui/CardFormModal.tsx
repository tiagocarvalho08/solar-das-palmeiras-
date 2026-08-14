import React, { useState, useEffect } from 'react';
import { Modal, Button, Input, TextArea, useToast, DatePicker, Checkbox, Select, AsyncSelect, ConfirmDialog } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { CreateCardDto, CardType, Card } from '../api/kanbanApi';
import { useTranslation } from 'react-i18next';
import { extractErrorMessage } from '../../../core/utils/error';

interface CardFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    laneId: string;
    laneName: string;
    squadId: string;
}

export const CardFormModal: React.FC<CardFormModalProps> = ({
    isOpen,
    onClose,
    onSuccess,
    laneId,
    laneName,
    squadId,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();
    const [loading, setLoading] = useState(false);

    // Auxiliary Data
    const [cardTypes, setCardTypes] = useState<CardType[]>([]);
    const [allSquadCards, setAllSquadCards] = useState<Card[]>([]);

    // Form Data
    const initialForm: CreateCardDto = {
        title: '',
        description: '',
        points: 0,
        targetDate: '',
        isCommunity: false,
        typeId: '',
        parentId: '',
    };
    const [formData, setFormData] = useState<CreateCardDto>(initialForm);

    const isDirty = formData.title.trim() !== '' ||
        (formData.description?.trim() || '') !== '' ||
        formData.points !== 0 ||
        formData.targetDate !== '' ||
        formData.isCommunity !== false ||
        formData.typeId !== '' ||
        formData.parentId !== '';

    const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

    const handleClose = () => {
        if (isDirty) {
            setShowDiscardConfirm(true);
        } else {
            onClose();
        }
    };

    const confirmDiscard = () => {
        setShowDiscardConfirm(false);
        setFormData(initialForm);
        onClose();
    };

    useEffect(() => {
        if (isOpen && squadId) {
            loadAuxData();
        }
    }, [isOpen, squadId]);

    const loadAuxData = async () => {
        try {
            const [types, cards] = await Promise.all([
                kanbanApi.getCardTypesBySquad(squadId),
                kanbanApi.getCardsBySquad(squadId)
            ]);
            setCardTypes(types);
            setAllSquadCards(cards);
        } catch (err) {
            console.error(err);
        }
    };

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
            if (!payload.typeId) delete payload.typeId;
            if (!payload.parentId) delete payload.parentId;

            await kanbanApi.createCardV2(laneId, payload);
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
            onClose={handleClose}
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

                <Select
                    label={t('kanban:card.type')}
                    value={formData.typeId || ''}
                    options={[
                        { label: t('common:select'), value: '' },
                        ...cardTypes.map(type => ({ label: type.name, value: type.id }))
                    ]}
                    onChange={(e) => setFormData({ ...formData, typeId: e.target.value })}
                    className="w-full"
                />

                <AsyncSelect<Card>
                    label="Parent Card (Optional)"
                    value={allSquadCards.find(c => c.id === formData.parentId) || null}
                    onChange={(selected) => setFormData({ ...formData, parentId: selected?.id || '' })}
                    loadOptions={async (query) => {
                        return (allSquadCards || []).filter(c =>
                        (c.title.toLowerCase().includes(query.toLowerCase()) ||
                            String(c.order).includes(query))
                        );
                    }}
                    getOptionLabel={(c) => `#${c.order} [${c.type?.name || 'No Type'}] ${c.title}`}
                    getOptionValue={(c) => c.id}
                    placeholder={allSquadCards.length ? t('common:select') : t('common:loading')}
                    key={`parent-select-${allSquadCards.length}`}
                    className="w-full"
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
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        {t('common:cancel')}
                    </button>
                    <Button type="submit" variant="primary" loading={loading} disabled={!formData.title.trim()}>
                        {t('common:save')}
                    </Button>
                </div>
            </form>

            <ConfirmDialog
                isOpen={showDiscardConfirm}
                title={t('common:discardDraftTitle', 'Descartar Rascunho')}
                description={t('common:discardDraftDescription', 'Você tem alterações não salvas. Deseja realmente descartar este rascunho?')}
                onConfirm={confirmDiscard}
                onCancel={() => setShowDiscardConfirm(false)}
                variant="danger"
            />
        </Modal>
    );
};
