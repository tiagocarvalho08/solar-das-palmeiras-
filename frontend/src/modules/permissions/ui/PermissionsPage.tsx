import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, Tabs, Card, Button, DataTable, Modal, TextArea, Badge, useToast } from '../../../core/ui';
import { permissionsApi } from '../api/permissionsApi';
import type { Permission, PermissionRequest, UserPermission } from '../api/permissionsApi';
import { Plus, Check, X, History, ShieldCheck } from 'lucide-react';

export const PermissionsPage: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const toast = useToast();
    const [activeTab, setActiveTab] = useState('request');
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [myRequests, setMyRequests] = useState<PermissionRequest[]>([]);
    const [pendingApprovals, setPendingApprovals] = useState<PermissionRequest[]>([]);
    const [myActivePermissions, setMyActivePermissions] = useState<UserPermission[]>([]);
    const [loading, setLoading] = useState(false);

    // Modals
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
    const [isDenyModalOpen, setIsDenyModalOpen] = useState(false);
    const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
    const [selectedRequest, setSelectedRequest] = useState<PermissionRequest | null>(null);
    const [justification, setJustification] = useState('');
    const [denialReason, setDenialReason] = useState('');

    useEffect(() => {
        loadData();
    }, [activeTab]);

    const loadData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'request') {
                const res = await permissionsApi.getPermissions();
                setPermissions(res.data || []);
            } else if (activeTab === 'myRequests') {
                const res = await permissionsApi.getPermissions();
                setMyRequests(res.data || []);
            } else if (activeTab === 'pending') {
                const res = await permissionsApi.getPendingApprovals();
                setPendingApprovals(res || []);
            } else if (activeTab === 'myPermissions') {
                // Example userId - in real app get from auth context
                const res = await permissionsApi.getUserPermissions('current');
                setMyActivePermissions(res || []);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleRequest = async () => {
        if (!selectedPermission) return;
        try {
            await permissionsApi.requestPermission({
                permissionId: selectedPermission.id,
                justification
            });
            toast.success(t('messages.requestSuccess'));
            setIsRequestModalOpen(false);
            setJustification('');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    const handleApprove = async (request: PermissionRequest) => {
        try {
            await permissionsApi.approveRequest(request.id, { approverId: 'current' });
            toast.success(t('messages.approveSuccess'));
            loadData();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    const handleDeny = async () => {
        if (!selectedRequest || !denialReason) return;
        try {
            await permissionsApi.denyRequest(selectedRequest.id, { approverId: 'current', reason: denialReason });
            toast.success(t('messages.denySuccess'));
            setIsDenyModalOpen(false);
            setDenialReason('');
            loadData();
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Error');
        }
    };

    const tabs = [
        { id: 'request', label: t('tabs.request'), icon: <Plus size={18} /> },
        { id: 'myRequests', label: t('tabs.myRequests'), icon: <History size={18} /> },
        { id: 'pending', label: t('tabs.pending'), icon: <ShieldCheck size={18} /> },
        { id: 'myPermissions', label: t('tabs.myPermissions'), icon: <ShieldCheck size={18} /> },
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('moduleName')}
                subtitle="Gerencie suas solicitações e aprovações de acesso"
                action={
                    <Button
                        onClick={() => setActiveTab('request')}
                        className="flex items-center gap-2"
                    >
                        <Plus size={18} />
                        {t('actions.request')}
                    </Button>
                }
            />

            <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

            <Card>
                {activeTab === 'request' && (
                    <DataTable
                        keyExtractor={(item) => item.id}
                        columns={[
                            { header: t('table.name'), accessorKey: 'name' },
                            { header: t('table.module'), accessorKey: 'module' },
                            { header: t('table.description'), accessorKey: 'description' },
                            {
                                header: t('table.actions'),
                                cell: (row) => (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => {
                                            setSelectedPermission(row);
                                            setIsRequestModalOpen(true);
                                        }}
                                    >
                                        {t('actions.request')}
                                    </Button>
                                )
                            }
                        ]}
                        data={permissions}
                        loading={loading}
                    />
                )}

                {activeTab === 'pending' && (
                    <DataTable
                        keyExtractor={(item) => item.id}
                        columns={[
                            { header: 'Solicitante', cell: (row) => row.user?.fullName },
                            { header: t('table.name'), cell: (row) => row.permission?.name },
                            { header: t('table.requestedAt'), cell: (row) => new Date(row.requestedAt).toLocaleDateString() },
                            {
                                header: t('table.actions'),
                                cell: (row) => (
                                    <div className="flex gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="bg-green-600 hover:bg-green-700 text-white"
                                            onClick={() => handleApprove(row)}
                                        >
                                            <Check size={16} />
                                        </Button>
                                        <Button
                                            variant="danger"
                                            size="sm"
                                            onClick={() => {
                                                setSelectedRequest(row);
                                                setIsDenyModalOpen(true);
                                            }}
                                        >
                                            <X size={16} />
                                        </Button>
                                    </div>
                                )
                            }
                        ]}
                        data={pendingApprovals}
                        loading={loading}
                    />
                )}

                {activeTab === 'myRequests' && (
                    <DataTable
                        keyExtractor={(item) => item.id}
                        columns={[
                            { header: t('table.name'), cell: (row) => row.permission?.name },
                            {
                                header: t('table.status'), cell: (row) => (
                                    <Badge variant={row.status === 'APPROVED' ? 'success' : row.status === 'DENIED' ? 'error' : 'warning'}>
                                        {t(`status.${row.status}`)}
                                    </Badge>
                                )
                            },
                            { header: t('table.requestedAt'), cell: (row) => new Date(row.requestedAt).toLocaleDateString() },
                        ]}
                        data={myRequests}
                        loading={loading}
                    />
                )}

                {activeTab === 'myPermissions' && (
                    <DataTable
                        keyExtractor={(item) => item.id}
                        columns={[
                            { header: t('table.name'), cell: (row) => row.permission?.name },
                            { header: t('table.module'), cell: (row) => row.permission?.module },
                            { header: t('table.expiresAt'), cell: (row) => row.expiresAt ? new Date(row.expiresAt).toLocaleDateString() : 'Permanente' },
                        ]}
                        data={myActivePermissions}
                        loading={loading}
                    />
                )}
            </Card>

            {/* Request Modal */}
            <Modal
                title={t('actions.request')}
                isOpen={isRequestModalOpen}
                onClose={() => setIsRequestModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsRequestModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button onClick={handleRequest}>{t('common:save')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-400">
                        <strong>Permissão:</strong> {selectedPermission?.name}<br />
                        <strong>Módulo:</strong> {selectedPermission?.module}
                    </p>
                    <TextArea
                        label="Justificativa"
                        placeholder={t('messages.justificationPlaceholder')}
                        value={justification}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setJustification(e.target.value)}
                        required
                    />
                </div>
            </Modal>

            {/* Deny Modal */}
            <Modal
                title={t('actions.deny')}
                isOpen={isDenyModalOpen}
                onClose={() => setIsDenyModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsDenyModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button variant="danger" onClick={handleDeny}>{t('actions.deny')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm">Por favor, informe o motivo da negação para o colaborador.</p>
                    <TextArea
                        label="Motivo"
                        value={denialReason}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDenialReason(e.target.value)}
                        required
                    />
                </div>
            </Modal>
        </div>
    );
};
