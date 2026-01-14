import React, { useState, useCallback } from 'react';
import { ToastContext } from './ToastContext';
import type { ToastMessage } from './ToastContext';
import { Toast } from './Toast';
import { v4 as uuidv4 } from 'uuid';

interface ToastProviderProps {
    children: React.ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const addToast = useCallback((message: Omit<ToastMessage, 'id'>) => {
        const id = uuidv4();
        const toast = {
            id,
            ...message,
        };
        setToasts((state) => [...state, toast]);
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts((state) => state.filter((toast) => toast.id !== id));
    }, []);

    const success = useCallback((message: string, duration?: number) => {
        addToast({ type: 'success', message, duration });
    }, [addToast]);

    const error = useCallback((message: string, duration?: number) => {
        addToast({ type: 'error', message, duration });
    }, [addToast]);

    const info = useCallback((message: string, duration?: number) => {
        addToast({ type: 'info', message, duration });
    }, [addToast]);

    const warning = useCallback((message: string, duration?: number) => {
        addToast({ type: 'warning', message, duration });
    }, [addToast]);

    return (
        <ToastContext.Provider value={{ addToast, removeToast, success, error, info, warning }}>
            {children}
            <div className="fixed top-4 left-4 z-[9999] flex flex-col gap-2">
                {toasts.map((toast) => (
                    <Toast key={toast.id} message={toast} onClose={removeToast} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};
