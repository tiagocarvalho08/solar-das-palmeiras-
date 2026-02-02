import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, Tabs, Card, Button, DataTable, Modal, TextArea, Badge, useToast, DatePicker, Input } from '../../../core/ui';
import { permissionsApi } from '../api/permissionsApi';
import type { Permission, PermissionRequest, UserPermission } from '../api/permissionsApi';
import { TeamPermissions } from './TeamPermissions';
import { Plus, Check, X, History, ShieldCheck, Users, Trash } from 'lucide-react';
import { extractErrorMessage } from '../../../core/utils/error';

export const PermissionsPage: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const { success, error: showError } = useToast();
    const [activeTab, setActiveTab] = useState('request');

    // Data States
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [myRequests, setMyRequests] = useState<PermissionRequest[]>([]);
    const [pendingApprovals, setPendingApprovals] = useState<PermissionRequest[]>([]);
    const [myActivePermissions, setMyActivePermissions] = useState<UserPermission[]>([]);

    // Pagination State
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, lastPage: 1 });
    const [searchQuery, setSearchQuery] = useState('');

    // Modals
    const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
    const [isDenyModalOpen, setIsDenyModalOpen] = useState(false);
    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
    const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
    const [selectedRequest, setSelectedRequest] = useState<PermissionRequest | null>(null);
    const [justification, setJustification] = useState('');
    const [denialReason, setDenialReason] = useState('');

    // Expiration State
    const [requestExpiresAt, setRequestExpiresAt] = useState<string>('');
    const [isRequestPermanent, setIsRequestPermanent] = useState(true);

    const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
    const [approveExpiresAt, setApproveExpiresAt] = useState<string>('');
    const [isApprovePermanent, setIsApprovePermanent] = useState(true);

    const loadData = useCallback(async (pageVal = pagination.page) => {
        setLoading(true);
        try {
            if (activeTab === 'request') {
                const [permsRes, userPermsRes] = await Promise.all([
                    permissionsApi.getPermissions({ page: pageVal, limit: pagination.limit, q: searchQuery }),
                    permissionsApi.getUserPermissions('current')
                ]);
                setPermissions(permsRes.data || []);
                setPagination(prev => ({
                    ...prev,
                    page: permsRes.meta.page,
                    limit: permsRes.meta.limit,
                    total: permsRes.meta.total,
                    lastPage: permsRes.meta.lastPage
                }));
                setMyActivePermissions(userPermsRes || []);
            } else if (activeTab === 'myRequests') {
                const res = await permissionsApi.getMyRequests();
                setMyRequests(res || []);
            } else if (activeTab === 'pending') {
                const res = await permissionsApi.getPendingApprovals();
                setPendingApprovals(res || []);
            } else if (activeTab === 'myPermissions') {
                const res = await permissionsApi.getUserPermissions('current');
                setMyActivePermissions(res || []);
            }
        } catch (error) {
            console.error(error);
            showError(t('common:errors.loadData'));
        } finally {
            setLoading(false);
        }
    }, [activeTab, pagination.limit, searchQuery, showError, t]);

    useEffect(() => {
        setPagination(prev => ({ ...prev, page: 1 }));
        loadData(1);
    }, [activeTab, loadData]);

    // Search effect
    useEffect(() => {
        const timer = setTimeout(() => {
            if (activeTab === 'request') loadData(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery, activeTab, loadData]);

    const handleRequest = async () => {
        if (!selectedPermission) return;
        try {
            await permissionsApi.requestPermission({
                permissionId: selectedPermission.id,
                justification,
                expiresAt: isRequestPermanent ? undefined : requestExpiresAt
            });
            success(t('messages.requestSuccess'));
            setIsRequestModalOpen(false);
            setJustification('');
        } catch (error: any) {
            const errorMap: Record<string, string> = {
                'Justification should not be empty': t('permissions:errors.justificationNotEmpty'),
                'justification should not be empty': t('permissions:errors.justificationNotEmpty'),
                'justification must be a string': t('permissions:errors.justificationRequired'),
                'User already has this active permission': t('permissions:errors.userAlreadyHasPermission'),
                'Bad Request': t('common:errors.badRequest'),
            };
            showError(extractErrorMessage(error, t, errorMap));
        }
    };

    const openApproveModal = (request: PermissionRequest) => {
        setSelectedRequest(request);
        if (request.requestedExpiresAt) {
            setApproveExpiresAt(request.requestedExpiresAt.split('T')[0]);
            setIsApprovePermanent(false);
        } else {
            setApproveExpiresAt('');
            setIsApprovePermanent(true);
        }
        setIsApproveModalOpen(true);
    };

    const handleApprove = async () => {
        if (!selectedRequest) return;
        try {
            await permissionsApi.approveRequest(selectedRequest.id, {
                expiresAt: isApprovePermanent ? undefined : approveExpiresAt
            });
            success(t('messages.approveSuccess'));
            setIsApproveModalOpen(false);
            loadData();
        } catch (error: any) {
            showError(error.response?.data?.message || 'Error');
        }
    };

    const handleDeny = async () => {
        if (!selectedRequest || !denialReason) return;
        try {
            await permissionsApi.denyRequest(selectedRequest.id, { approverId: 'current', reason: denialReason });
            success(t('messages.denySuccess'));
            setIsDenyModalOpen(false);
            setDenialReason('');
            loadData();
        } catch (error: any) {
            showError(error.response?.data?.message || 'Error');
        }
    };

    const handleRevokeMyPermission = async () => {
        if (!selectedPermission) return;
        try {
            await permissionsApi.revokeMyPermission(selectedPermission.id);
            success(t('selfRevoke.success'));
            setIsRevokeModalOpen(false);
            setSelectedPermission(null);
            loadData();
        } catch (error: any) {
            showError(error.response?.data?.message || t('selfRevoke.error'));
        }
    };

    // Client-side filtering for tabs that don't support server-side search yet (or small lists)
    const filteredMyPermissions = myActivePermissions.filter(p =>
        p.permission.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.permission.module.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const showSearch = ['request', 'myPermissions'].includes(activeTab);

    const tabs = [
        { id: 'request', label: t('tabs.request'), icon: <Plus size={18} /> },
        { id: 'myRequests', label: t('tabs.myRequests'), icon: <History size={18} /> },
        { id: 'pending', label: t('tabs.pending'), icon: <ShieldCheck size={18} /> },
        { id: 'myPermissions', label: t('tabs.myPermissions'), icon: <ShieldCheck size={18} /> },
        { id: 'team', label: t('tabs.teamManagement'), icon: <Users size={18} /> },
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('moduleName')}
                subtitle="Gerencie suas solicitações e aprovações de acesso"
            />

            <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

            <Card>
                {showSearch && (
                    <div className="p-4 border-b border-gray-100">
                        <Input
                            placeholder={t('table.searchPlaceholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        // Search triggered by useEffect
                        />
                    </div>
                )}

                {activeTab === 'request' && (
                    <DataTable
                        keyExtractor={(item) => item.id}
                        columns={[
                            { header: t('table.name'), accessorKey: 'name' },
                            { header: t('table.module'), accessorKey: 'module' },
                            { header: t('table.description'), accessorKey: 'description' },
                            {
                                header: t('table.actions'),
                                stickyRight: true,
                                cell: (row) => {
                                    const hasPermission = myActivePermissions.some(p => p.permissionId === row.id);

                                    if (hasPermission) {
                                        return (
                                            <Button
                                                variant="danger"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedPermission(row);
                                                    setIsRevokeModalOpen(true);
                                                }}
                                                title={t('selfRevoke.buttonTitle')}
                                            >
                                                {t('common:remove') || 'Remover'}
                                            </Button>
                                        );
                                    }

                                    return (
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
                                    );
                                }
                            }
                        ]}
                        data={permissions}
                        loading={loading}
                        pagination={{
                            page: pagination.page,
                            total: pagination.total,
                            limit: pagination.limit,
                            onNext: () => loadData(pagination.page + 1),
                            onPrev: () => loadData(pagination.page - 1)
                        }}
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
                                stickyRight: true,
                                cell: (row) => (
                                    <div className="flex gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="bg-green-600 hover:bg-green-700 text-white"
                                            onClick={() => openApproveModal(row)}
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
                            {
                                header: t('table.actions'),
                                stickyRight: true,
                                cell: (row) => (
                                    <Button
                                        variant="danger"
                                        size="sm"
                                        onClick={() => {
                                            setSelectedPermission(row.permission);
                                            setIsRevokeModalOpen(true);
                                        }}
                                        title={t('selfRevoke.buttonTitle')}
                                    >
                                        <Trash size={16} />
                                    </Button>
                                )
                            }
                        ]}
                        data={filteredMyPermissions}
                        loading={loading}
                    />
                )}

                {activeTab === 'team' && (
                    <div className="p-2">
                        <TeamPermissions />
                    </div>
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
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="req-permanent"
                            checked={isRequestPermanent}
                            onChange={(e) => setIsRequestPermanent(e.target.checked)}
                        />
                        <label htmlFor="req-permanent" className="text-sm">Acesso Permanente</label>
                    </div>
                    {!isRequestPermanent && (
                        <DatePicker
                            label="Data de Expiração"
                            value={requestExpiresAt}
                            onChange={(date) => setRequestExpiresAt(date)}
                            minDate={new Date()}
                        />
                    )}
                </div>
            </Modal>

            {/* Approve Modal */}
            <Modal
                title="Aprovar Solicitação"
                isOpen={isApproveModalOpen}
                onClose={() => setIsApproveModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsApproveModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={handleApprove}>Confirmar Aprovação</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-400">
                        Defina a validade para esta permissão.
                    </p>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="approve-permanent"
                            checked={isApprovePermanent}
                            onChange={(e) => setIsApprovePermanent(e.target.checked)}
                        />
                        <label htmlFor="approve-permanent" className="text-sm">Acesso Permanente</label>
                    </div>
                    {!isApprovePermanent && (
                        <DatePicker
                            label="Data de Expiração"
                            value={approveExpiresAt}
                            onChange={(date) => setApproveExpiresAt(date)}
                            minDate={new Date()}
                        />
                    )}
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

            {/* Revoke My Permission Modal */}
            <Modal
                title={t('selfRevoke.modalTitle')}
                isOpen={isRevokeModalOpen}
                onClose={() => setIsRevokeModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsRevokeModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button variant="danger" onClick={handleRevokeMyPermission}>{t('common:confirm')}</Button>
                    </div>
                }
            >
                <p>{t('selfRevoke.message', { permission: selectedPermission?.name })}</p>
            </Modal>
        </div>
    );
};
