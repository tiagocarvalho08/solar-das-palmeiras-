import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../core/ui/Modal';
import { Button } from '../../../core/ui/Button';
import { FileAttachment } from '../../../core/ui/FileAttachment';
import { campaignsApi } from '../api/campaignsApi';
import { useToast } from '../../../core/ui/toast/useToast';

interface ParticipantImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    onSuccess: (importId: string) => void;
}

export const ParticipantImportModal: React.FC<ParticipantImportModalProps> = ({
    isOpen,
    onClose,
    campaignId,
    onSuccess
}) => {
    const { t } = useTranslation('campaigns');
    const { success, error } = useToast();
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleImport = async () => {
        if (!file) {
            error(t('alerts.fileRequired'));
            return;
        }

        setIsProcessing(true);
        try {
            const result = await campaignsApi.importParticipants(campaignId, file);
            success(t('alerts.importSuccess'));
            onSuccess(result.importId);
            onClose();
        } catch (err: any) {
            console.error('Import failed', err);
            error(err.response?.data?.message || t('alerts.importError'));
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('import.participantsTitle')}
            size="md"
            footer={
                <div className="flex gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={isProcessing}>
                        {t('actions.cancel')}
                    </Button>
                    <Button
                        onClick={handleImport}
                        loading={isProcessing}
                        disabled={!file}
                    >
                        {t('actions.startImport')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <p className="text-sm text-gray-500">
                    {t('import.participantsDescription')}
                </p>

                <div className="p-4 bg-blue-50 rounded border border-blue-100 text-sm text-blue-700">
                    <strong>{t('import.layoutTitle')}</strong>
                    <p className="mt-2 font-mono text-xs break-all">
                        {t('import.layoutDescription')}
                    </p>
                </div>

                <FileAttachment
                    label={t('import.fileLabel')}
                    onChange={(f: File | null) => setFile(f)}
                    accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                />
            </div>
        </Modal>
    );
};
