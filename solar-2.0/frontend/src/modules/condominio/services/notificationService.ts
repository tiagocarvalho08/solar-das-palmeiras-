// Service Worker & Push Notification Service para o PWA Mobile-First

export interface NotificationPreferences {
    enablePush: boolean;
    reminderD1: boolean; // D-1 (Vencimento amanhã)
    reminderD0: boolean; // D-0 (Vencimento hoje)
    notifyNewExpense: boolean;
    notifyPayment: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
    enablePush: true,
    reminderD1: true,
    reminderD0: true,
    notifyNewExpense: true,
    notifyPayment: true
};

export const requestNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
        console.log('[NotificationService] Este navegador não suporta notificações de desktop.');
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
};

export const triggerLocalNotification = (title: string, body: string, icon = '/icons/icon-192.png') => {
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            new Notification(title, {
                body,
                icon,
                badge: icon,
                tag: 'solar-palmeiras-notification'
            });
        } catch (e) {
            console.log('[NotificationService] Fallback de notificação local:', e);
        }
    }
};

export const sendServiceWorkerPush = async (title: string, body: string) => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
            type: 'SHOW_NOTIFICATION',
            title,
            body
        });
    } else {
        triggerLocalNotification(title, body);
    }
};
