import React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../../core/ui/Modal';
import { Button } from '../../../core/ui/Button';
import type { Notification } from '../api/notificationsApi';
import { AlertTriangle, XCircle, CheckCircle, Info, Calendar, Clock } from 'lucide-react';

interface NotificationDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    notification: Notification | null;
}

export const NotificationDetailsModal: React.FC<NotificationDetailsModalProps> = ({
    isOpen,
    onClose,
    notification
}) => {
    const { t } = useTranslation(['notifications', 'common']);

    if (!notification) return null;

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'WARNING': return <AlertTriangle className="text-yellow-500" size={24} />;
            case 'ERROR': return <XCircle className="text-red-500" size={24} />;
            case 'SUCCESS': return <CheckCircle className="text-green-500" size={24} />;
            default: return <Info className="text-blue-500" size={24} />;
        }
    };

    const getTypeLabel = (type: string) => {
        switch (type) {
            case 'WARNING': return t('common:warning', 'Warning');
            case 'ERROR': return t('common:error', 'Error');
            case 'SUCCESS': return t('common:success', 'Success');
            default: return t('common:info', 'Information');
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('details.title', 'Notification Details')}
            size="md"
        >
            <div className="space-y-6">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-gray-50 rounded-full">
                        {getTypeIcon(notification.type)}
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900 leading-tight">
                            {notification.title}
                        </h3>
                        <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            {getTypeLabel(notification.type)}
                        </span>
                    </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                    {notification.message}
                </div>

                <div className="flex items-center gap-6 text-sm text-gray-500 border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-2">
                        <Calendar size={16} />
                        <span>{new Date(notification.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock size={16} />
                        <span>{new Date(notification.createdAt).toLocaleTimeString()}</span>
                    </div>
                </div>

                <div className="flex justify-end pt-2">
                    <Button onClick={onClose} variant="secondary">
                        {t('common:close', 'Close')}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
