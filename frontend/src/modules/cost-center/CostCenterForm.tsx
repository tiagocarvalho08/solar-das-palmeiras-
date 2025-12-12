import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../core/ui/Modal';
import { Input } from '../../core/ui/Input';
import { TextArea } from '../../core/ui/TextArea';
import { CostCenterApi } from './api/cost-center.api';
import type { CreateCostCenterDto, UpdateCostCenterDto } from './types';

interface CostCenterFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    costCenterId?: string | null; // If present, Edit mode
}

export const CostCenterForm: React.FC<CostCenterFormProps> = ({ isOpen, onClose, onSuccess, costCenterId }) => {
    const { t } = useTranslation('costCenter');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form fields
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isActive, setIsActive] = useState(true);

    // Load data for edit
    useEffect(() => {
        if (isOpen && costCenterId) {
            setLoading(true);
            CostCenterApi.findOne(costCenterId)
                .then(data => {
                    setCode(data.code);
                    setName(data.name);
                    setDescription(data.description || '');
                    setIsActive(data.isActive);
                })
                .catch(err => {
                    console.error(err);
                    setError(t('messages.loadError'));
                })
                .finally(() => setLoading(false));
        } else if (isOpen) {
            // Reset for create
            setCode('');
            setName('');
            setDescription('');
            setIsActive(true);
            setError(null);
        }
    }, [isOpen, costCenterId]);

    const handleSave = async () => {
        if (!code || !name) {
            setError(t('validation.required'));
            return;
        }

        setLoading(true);
        setError(null);

        try {
            if (costCenterId) {
                // Update
                const dto: UpdateCostCenterDto = { code, name, description, isActive };
                await CostCenterApi.update(costCenterId, dto);
            } else {
                // Create
                const dto: CreateCostCenterDto = { code, name, description };
                await CostCenterApi.create(dto);
            }
            onSuccess();
            onClose();
        } catch (err: any) {
            setError(err.message || t('messages.saveError'));
        } finally {
            setLoading(false);
        }
    };

    const footer = (
        <>
            <button
                onClick={onClose}
                className="px-4 py-2 rounded text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            >
                {t('actions.cancel')}
            </button>
            <button
                onClick={handleSave}
                disabled={loading}
                className="px-4 py-2 rounded text-white disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary-color)' }}
            >
                {loading ? '...' : t('actions.save')}
            </button>
        </>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={costCenterId ? t('form.titleEdit') : t('form.titleNew')}
            footer={footer}
            size="md"
        >
            <div className="space-y-4">
                {error && <div className="p-3 bg-red-50 text-red-600 rounded text-sm">{error}</div>}

                <Input
                    label={`${t('form.code')} *`}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={t('form.placeholders.code')}
                    maxLength={20}
                />

                <Input
                    label={`${t('form.name')} *`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('form.placeholders.name')}
                    maxLength={150}
                />

                <TextArea
                    label={t('form.description')}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('form.placeholders.description')}
                    rows={3}
                    maxLength={500}
                />

                {costCenterId && (
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                            id="isActive"
                            className="rounded border-gray-300 text-[var(--primary-color)] focus:ring-[var(--primary-color)]"
                        />
                        <label htmlFor="isActive" className="text-sm font-medium cursor-pointer">
                            {t('form.isActive')}
                        </label>
                    </div>
                )}
            </div>
        </Modal>
    );
};
