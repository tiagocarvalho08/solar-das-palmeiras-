
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { notificationsApi } from '../api/notificationsApi';
import type { Notification } from '../api/notificationsApi';
import { Button, PageHeader, Section, Select } from '../../../core/ui';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Check, Info, AlertTriangle, XCircle, CheckCircle } from 'lucide-react';
import { NotificationDetailsModal } from './NotificationDetailsModal';
import { useToast } from '../../../core/ui/toast';

export const NotificationList: React.FC = () => {
    const { t } = useTranslation(['notifications', 'common']);
    const { success } = useToast();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState('all'); // all, unread

    const fetchNotifications = async () => {
        setLoading(true);
        try {
            const read = filter === 'unread' ? false : undefined;
            const data = await notificationsApi.findAll(undefined, read, 100);
            setNotifications(data.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [filter]);

    const handleMarkAsRead = async (id: string) => {
        await notificationsApi.markAsRead(id);
        fetchNotifications();
    };

    const handleMarkAllAsRead = async () => {
        await notificationsApi.markAllAsRead();
        fetchNotifications();
        success(t('messages.allMarkedRead', 'All marked as read'));
    };

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'WARNING': return <AlertTriangle className="text-yellow-500" size={18} />;
            case 'ERROR': return <XCircle className="text-red-500" size={18} />;
            case 'SUCCESS': return <CheckCircle className="text-green-500" size={18} />;
            default: return <Info className="text-blue-500" size={18} />;
        }
    };

    const columns: ColumnDef<Notification>[] = [
        {
            header: '',
            accessorKey: 'type',
            cell: (row) => getTypeIcon(row.type),
            className: 'w-10'
        },
        {
            header: t('list.title', 'Title'),
            accessorKey: 'title',
            cell: (row) => (
                <div className="max-w-[500px] whitespace-normal break-words">
                    <div className={`font-medium mb-1 ${!row.read ? 'text-black' : 'text-gray-600'}`}>
                        {row.title}
                    </div>
                    <div className="text-sm text-gray-500 break-words">{row.message}</div>
                </div>
            )
        },
        {
            header: t('list.date', 'Date'),
            accessorKey: 'createdAt',
            cell: (row) => new Date(row.createdAt).toLocaleString()
        },
        {
            header: t('common:actions', 'Actions'),
            className: 'text-right',
            cell: (row) => !row.read && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleMarkAsRead(row.id)}
                    title={t('actions.markAsRead', 'Mark as read')}
                >
                    <Check size={16} />
                </Button>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('page.title', 'Notifications')}
                subtitle={t('page.subtitle', 'Manage your system notifications')}
                action={
                    <Button onClick={handleMarkAllAsRead} variant="secondary">
                        {t('actions.markAllRead', 'Mark all as read')}
                    </Button>
                }
            />

            <Section title={t('page.title', 'Notifications')}>
                <div className="flex justify-end mb-4">
                    <div className="w-48">
                        <Select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            options={[
                                { value: 'all', label: t('filter.all', 'All Notifications') },
                                { value: 'unread', label: t('filter.unread', 'Unread Only') }
                            ]}
                        />
                    </div>
                </div>

                <DataTable
                    data={notifications}
                    columns={columns}
                    loading={loading}
                    keyExtractor={item => item.id}
                    emptyMessage={t('list.empty', 'No notifications found')}
                    onRowClick={(row) => {
                        if (!row.read) handleMarkAsRead(row.id);
                        setSelectedNotification(row);
                    }}
                />
            </Section>

            <NotificationDetailsModal
                isOpen={!!selectedNotification}
                onClose={() => setSelectedNotification(null)}
                notification={selectedNotification}
            />
        </div>
    );
};
