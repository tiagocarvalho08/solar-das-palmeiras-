import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useTranslation } from 'react-i18next';

interface ConfirmOptions {
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary';
}

interface AlertOptions {
    title: string;
    message: string;
    okLabel?: string;
}

interface UIContextType {
    confirm: (options: ConfirmOptions) => Promise<boolean>;
    alert: (options: AlertOptions) => Promise<void>;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { t } = useTranslation('common');

    // Confirm State
    const [confirmState, setConfirmState] = useState<ConfirmOptions & { isOpen: boolean }>({
        isOpen: false,
        title: '',
        description: '',
    });
    const confirmResolver = useRef<((value: boolean) => void) | null>(null);

    // Alert State
    const [alertState, setAlertState] = useState<AlertOptions & { isOpen: boolean }>({
        isOpen: false,
        title: '',
        message: '',
    });
    const alertResolver = useRef<(() => void) | null>(null);

    const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
        setConfirmState({ ...options, isOpen: true });
        return new Promise((resolve) => {
            confirmResolver.current = resolve;
        });
    }, []);

    const handleConfirmClose = (result: boolean) => {
        setConfirmState((prev) => ({ ...prev, isOpen: false }));
        if (confirmResolver.current) {
            confirmResolver.current(result);
            confirmResolver.current = null;
        }
    };

    const alert = useCallback((options: AlertOptions): Promise<void> => {
        setAlertState({ ...options, isOpen: true });
        return new Promise((resolve) => {
            alertResolver.current = resolve;
        });
    }, []);

    const handleAlertClose = () => {
        setAlertState((prev) => ({ ...prev, isOpen: false }));
        if (alertResolver.current) {
            alertResolver.current();
            alertResolver.current = null;
        }
    };

    return (
        <UIContext.Provider value={{ confirm, alert }}>
            {children}

            {/* Global Confirm Dialog */}
            <ConfirmDialog
                isOpen={confirmState.isOpen}
                title={confirmState.title}
                description={confirmState.description}
                confirmLabel={confirmState.confirmLabel || t('confirm', 'Confirmar')}
                cancelLabel={confirmState.cancelLabel || t('cancel', 'Cancelar')}
                variant={confirmState.variant}
                onConfirm={() => handleConfirmClose(true)}
                onCancel={() => handleConfirmClose(false)}
            />

            {/* Global Alert Dialog */}
            <Modal
                isOpen={alertState.isOpen}
                onClose={handleAlertClose}
                title={alertState.title}
                size="sm"
            >
                <div className="space-y-6">
                    <p className="text-gray-600">{alertState.message}</p>
                    <div className="flex justify-end">
                        <Button variant="primary" onClick={handleAlertClose}>
                            {alertState.okLabel || 'OK'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </UIContext.Provider>
    );
};

export const useUI = () => {
    const context = useContext(UIContext);
    if (context === undefined) {
        throw new Error('useUI must be used within a UIProvider');
    }
    return context;
};
