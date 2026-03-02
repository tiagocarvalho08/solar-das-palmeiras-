import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, FileSpreadsheet } from 'lucide-react';
import {
    Button,
    Select,
    Modal,
    useToast,
} from '../../../core/ui';
import { campaignsApi } from '../api/campaignsApi';

interface GoalImportModalProps {
    campaignId: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

const GOAL_TYPES = [
    { label: 'Faturamento', value: 'FATURAMENTO' },
    { label: 'Cobertura', value: 'COBERTURA' },
];

export const GoalImportModal: React.FC<GoalImportModalProps> = ({
    campaignId,
    isOpen,
    onClose,
    onSuccess,
}) => {
    const { t } = useTranslation(['campaigns', 'common']);
    const { success, error } = useToast();

    const [goalType, setGoalType] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        if (selected) {
            const ext = selected.name.split('.').pop()?.toLowerCase();
            if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
                error(t('campaigns:goals.errors.invalidFileType'));
                return;
            }
            setFile(selected);
        }
    };

    const handleSubmit = async () => {
        if (!goalType) {
            error(t('campaigns:goals.errors.goalTypeRequired'));
            return;
        }
        if (!file) {
            error(t('campaigns:goals.errors.fileRequired'));
            return;
        }

        setLoading(true);
        try {
            // No modo multi-grupo, o groupType é enviado como "MULTIPLE" ou vago para o backend processar
            const result = await campaignsApi.importGoals(campaignId, 'MULTIPLE', goalType, file);
            success(t('campaigns:goals.success.import', { version: result.version, count: result.totalRecords }));
            resetForm();
            onSuccess();
            onClose();
        } catch (err: any) {
            const msg = err?.response?.data?.message || t('campaigns:goals.errors.importFailed');
            error(msg);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setGoalType('');
        setFile(null);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title={t('campaigns:goals.importTitle')}
        >
            <div className="space-y-5 p-1">
                <p className="text-sm text-gray-500">
                    {t('campaigns:goals.importDescription')}
                </p>

                {/* Tipo de Meta */}
                <Select
                    label={t('campaigns:goals.fields.goalType')}
                    value={goalType}
                    onChange={(e) => setGoalType(e.target.value)}
                    options={GOAL_TYPES}
                    placeholder={t('campaigns:goals.placeholders.selectGoalType') || 'Selecione o tipo de meta...'}
                    required
                />

                {/* Upload de Arquivo */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('campaigns:goals.fields.file')}
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-400 transition-colors cursor-pointer">
                        <input
                            type="file"
                            accept=".csv,.xlsx,.xls"
                            onChange={handleFileChange}
                            className="hidden"
                            id="goal-file-upload"
                        />
                        <label htmlFor="goal-file-upload" className="cursor-pointer">
                            {file ? (
                                <div className="flex items-center justify-center gap-2 text-sm text-gray-700">
                                    <FileSpreadsheet size={20} className="text-green-600" />
                                    <span className="font-medium">{file.name}</span>
                                    <span className="text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2">
                                    <Upload size={24} className="text-gray-400" />
                                    <span className="text-sm text-gray-500">
                                        {t('campaigns:goals.uploadHint')}
                                    </span>
                                </div>
                            )}
                        </label>
                    </div>
                </div>

                {/* Layout esperado */}
                <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-xs font-medium text-blue-700 mb-1">{t('campaigns:goals.layoutTitle')}</p>
                    <p className="text-xs text-blue-600 font-mono">
                        Código do participante; Nome do participante; Posição do ranking; Pontuação; Nome do Grupo; Valor do GAP; Meta Individual
                    </p>
                </div>

                {/* Ações */}
                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        variant="ghost"
                        onClick={handleClose}
                        disabled={loading}
                    >
                        {t('common:cancel')}
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={loading || !goalType || !file}
                    >
                        <Upload size={16} className="mr-2" />
                        {t('campaigns:goals.importButton')}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
