
import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Notification } from '../api/notificationsApi';
import { notificationsApi } from '../api/notificationsApi';
import { useModuleConfig } from '../../configuration/hooks';
import { Button } from '../../../core/ui';
import { NotificationDetailsModal } from './NotificationDetailsModal';

export const NotificationPopover: React.FC = () => {
    const { t } = useTranslation(['notifications', 'common']);
    const navigate = useNavigate();
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const popoverRef = useRef<HTMLDivElement>(null);
    const { config } = useModuleConfig('notifications');
    const latestCountConfig = config.find(c => c.key === 'latestCount')?.value;
    const latestCount = Number(latestCountConfig) || 5;

    const fetchNotifications = async () => {
        try {
            const [data, count] = await Promise.all([
                notificationsApi.findAll(undefined, undefined, latestCount),
                notificationsApi.getUnreadCount()
            ]);
            setNotifications(data.data);
            setUnreadCount(count);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        }
    };

    useEffect(() => {
        fetchNotifications();
        // Poll every 30 seconds
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, [latestCount]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleMarkAsRead = async (id: string) => {
        await notificationsApi.markAsRead(id);
        fetchNotifications();
    };

    const handleViewAll = () => {
        setIsOpen(false);
        navigate('/notifications');
    };

    const togglePopover = () => {
        if (!isOpen) fetchNotifications();
        setIsOpen(!isOpen);
    };

    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);

    return (
        <div className="relative" ref={popoverRef}>
            <button
                onClick={togglePopover}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 relative"
            >
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-semibold text-gray-800">{t('popover.title', 'Notifications')}</h3>
                        {unreadCount > 0 && (
                            <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">
                                {unreadCount} {t('popover.new', 'new')}
                            </span>
                        )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <div className="p-4 text-center text-gray-500 text-sm">
                                {t('popover.empty', 'No notifications')}
                            </div>
                        ) : (
                            notifications.map((notif) => (
                                <div
                                    key={notif.id}
                                    onClick={() => {
                                        if (!notif.read) handleMarkAsRead(notif.id);
                                        setSelectedNotification(notif);
                                        setIsOpen(false); // Close popover when opening details
                                    }}
                                    className={`px-4 py-3 hover:bg-gray-50 border-b border-gray-50 last:border-0 transition-colors cursor-pointer ${!notif.read ? 'bg-blue-50/30' : ''}`}
                                >
                                    <div className="flex justify-between items-start gap-2">
                                        <div className="flex-1">
                                            <p className={`text-sm ${!notif.read ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                                                {notif.title}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                                {notif.message}
                                            </p>
                                            <p className="text-[10px] text-gray-400 mt-1">
                                                {new Date(notif.createdAt).toLocaleString()}
                                            </p>
                                        </div>
                                        {!notif.read && (
                                            <button
                                                onClick={(e) => { e.stopPropagation(); handleMarkAsRead(notif.id); }}
                                                className="text-blue-500 hover:text-blue-700 p-1 rounded-full hover:bg-blue-100"
                                                title={t('actions.markAsRead', 'Mark as read')}
                                            >
                                                <Check size={14} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="p-2 border-t border-gray-100 bg-gray-50 rounded-b-xl">
                        <Button
                            variant="ghost"
                            className="w-full text-sm text-primary justify-center"
                            onClick={handleViewAll}
                        >
                            {t('popover.viewAll', 'View all notifications')}
                        </Button>
                    </div>
                </div>
            )}

            <NotificationDetailsModal
                isOpen={!!selectedNotification}
                onClose={() => setSelectedNotification(null)}
                notification={selectedNotification}
            />
        </div>
    );
};
