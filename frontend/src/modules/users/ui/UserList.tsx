import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { useToast } from '../../../core/ui/toast';
import { usersApi, UserStatus } from '../api/usersApi';
import type { User } from '../api/usersApi';
import { Pencil, Power, Ban, Plus } from 'lucide-react';
import { useUI } from '../../../core/contexts/UIContext';

export const UserList: React.FC = () => {
    const { t } = useTranslation('users');
    const { confirm } = useUI();
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [data, setData] = useState<User[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');

    const LIMIT = 10;

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await usersApi.getAll({ page, limit: LIMIT, q: search });
            setData(res.data);
            setTotal(res.meta.total);
        } catch (error) {
            console.error(error);
            addToast({ type: 'error', message: 'Error loading users' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [page, search]);

    const handleStatusToggle = async (id: string, currentStatus: UserStatus) => {
        const newStatus = currentStatus === UserStatus.ACTIVE ? UserStatus.INACTIVE : UserStatus.ACTIVE;

        const confirmed = await confirm({
            title: t('status.confirmTitle', 'Change Status'),
            description: t('status.confirmDescription', 'Are you sure you want to change this user status?'),
            confirmLabel: t('confirm', 'Confirm'),
            cancelLabel: t('cancel', 'Cancel'),
            variant: 'primary'
        });

        if (!confirmed) return;

        try {
            await usersApi.updateStatus(id, newStatus);
            addToast({ type: 'success', message: t('messages.successStatus') });
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: 'Error updating status' });
        }
    };

    const columns: ColumnDef<User>[] = [
        { header: t('fields.preferredName'), accessorKey: 'preferredName', className: 'font-medium' },
        { header: t('fields.fullName'), accessorKey: 'fullName', className: 'text-gray-500' },
        { header: t('fields.personalEmail'), accessorKey: 'personalEmail' },
        {
            header: t('fields.status'),
            accessorKey: 'status',
            cell: (user) => (
                <Badge variant={user.status === UserStatus.ACTIVE ? 'success' : user.status === UserStatus.INACTIVE ? 'error' : 'warning'}>
                    {t(`status.${user.status.toLowerCase()}`)}
                </Badge>
            )
        },
        {
            header: '',
            accessorKey: 'id',
            className: 'text-right',
            stickyRight: true,
            cell: (user) => (
                <div className="flex gap-2 justify-end">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/admin/users/${user.id}`)}
                        title={t('edit')}
                    >
                        <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStatusToggle(user.id, user.status)}
                        title={user.status === UserStatus.ACTIVE ? t('status.inactive') : t('status.active')}
                        className={user.status === UserStatus.ACTIVE ? "text-red-600 hover:bg-red-50" : "text-green-600 hover:bg-green-50"}
                    >
                        {user.status === UserStatus.ACTIVE ? <Ban className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('title')}
                subtitle={t('subtitle')}
                action={
                    <Button onClick={() => navigate('/admin/users/new')} icon={<Plus className="w-4 h-4" />}>
                        {t('new')}
                    </Button>
                }
            />

            <div className="flex justify-between items-center bg-white p-4 rounded-lg border border-gray-200">
                <input
                    type="text"
                    placeholder="Search users..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="px-4 py-2 border rounded-md w-64 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white text-gray-900"
                />
            </div>

            <DataTable
                data={data}
                columns={columns}
                loading={loading}
                keyExtractor={(user) => user.id}
                pagination={{
                    page,
                    total,
                    limit: LIMIT,
                    onNext: () => setPage(p => p + 1),
                    onPrev: () => setPage(p => p - 1)
                }}
            />
        </div>
    );
};
