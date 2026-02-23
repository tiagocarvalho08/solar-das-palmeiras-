import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, DataTable, useToast, Input, Modal, DatePicker, Badge, Tabs } from '../../../core/ui';
import { usersApi } from '../../users/api/usersApi';
import { extractErrorMessage } from '../../../core/utils/error';
import { permissionsApi } from '../api/permissionsApi';
import { Search, Edit, Trash2, Plus } from 'lucide-react';
import type { User } from '../../users/api/usersApi';
import type { UserPermission, Permission } from '../api/permissionsApi';

interface PermissionGroupInfo {
    id: string;
    name: string;
    description?: string;
}

export const TeamPermissions: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const toast = useToast();
    const [loading, setLoading] = useState(false);

    // Subordinates list
    const [subordinates, setSubordinates] = useState<User[]>([]);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, lastPage: 1 });
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSubordinate, setSelectedSubordinate] = useState<User | null>(null);

    // Subordinate Data
    const [subordinatePermissions, setSubordinatePermissions] = useState<UserPermission[]>([]);
    const [userGroups, setUserGroups] = useState<PermissionGroupInfo[]>([]);
    const [allAvailableGroups, setAllAvailableGroups] = useState<PermissionGroupInfo[]>([]);
    const [activeSubTab, setActiveSubTab] = useState('direct');

    // Modals
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingPermission, setEditingPermission] = useState<UserPermission | null>(null);
    const [editExpiresAt, setEditExpiresAt] = useState('');
    const [isPermanent, setIsPermanent] = useState(false);

    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
    const [permissionToRevoke, setPermissionToRevoke] = useState<UserPermission | null>(null);

    const [isAssignGroupModalOpen, setIsAssignGroupModalOpen] = useState(false);
    const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);

    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
    const [grantSearchQuery, setGrantSearchQuery] = useState('');
    const [grantExpiresAt, setGrantExpiresAt] = useState('');

    useEffect(() => {
        loadSubordinates(1);
        loadAllGroups();
        loadAllPermissions();
    }, []);

    const loadSubordinates = async (pageVal = 1) => {
        setLoading(true);
        try {
            const res = await usersApi.getSubordinates({ q: searchQuery, page: pageVal, limit: pagination.limit });
            setSubordinates(res.data || []);
            setPagination({
                page: res.meta?.page || 1,
                limit: res.meta?.limit || 10,
                total: res.meta?.total || 0,
                lastPage: res.meta?.lastPage || 1
            });
            setSelectedSubordinate(null);
            setSubordinatePermissions([]);
        } catch {
            toast.error('Erro ao carregar subordinados');
        } finally {
            setLoading(false);
        }
    };

    const loadAllGroups = async () => {
        try {
            const res = await permissionsApi.getGroups({ limit: 100 });
            setAllAvailableGroups(res.data || []);
        } catch {
            console.error('Failed to load groups');
        }
    };

    const loadAllPermissions = async () => {
        try {
            const res = await permissionsApi.getPermissions({ limit: 1000 });
            setAllPermissions(res.data || []);
        } catch {
            console.error('Failed to load permissions list');
        }
    };

    const handleSelectSubordinate = async (user: User) => {
        setSelectedSubordinate(user);
        setLoading(true);
        try {
            const [permsRes, groupsRes] = await Promise.all([
                permissionsApi.getUserPermissions(user.id),
                permissionsApi.getUserGroups(user.id)
            ]);
            setSubordinatePermissions(permsRes || []);
            setUserGroups(groupsRes || []);
            setSelectedGroupIds(groupsRes?.map((g: PermissionGroupInfo) => g.id) || []);
        } catch {
            toast.error('Erro ao carregar dados do usuário');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (perm: UserPermission) => {
        setEditingPermission(perm);
        if (perm.expiresAt) {
            setEditExpiresAt(new Date(perm.expiresAt).toISOString().split('T')[0]);
            setIsPermanent(false);
        } else {
            setEditExpiresAt('');
            setIsPermanent(true);
        }
        setIsEditModalOpen(true);
    };

    const handleSaveEdit = async () => {
        if (!selectedSubordinate || !editingPermission) return;
        try {
            await permissionsApi.updateUserPermission(
                selectedSubordinate.id,
                editingPermission.permissionId,
                isPermanent ? '' : editExpiresAt
            );
            toast.success('Permissão atualizada com sucesso');
            setIsEditModalOpen(false);
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: unknown) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    const handleConfirmRevoke = async () => {
        if (!selectedSubordinate || !permissionToRevoke) return;
        try {
            await permissionsApi.revokeUserPermission(selectedSubordinate.id, permissionToRevoke.permissionId);
            toast.success('Permissão revogada');
            setIsRevokeModalOpen(false);
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: unknown) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    const handleSaveUserGroups = async () => {
        if (!selectedSubordinate) return;
        try {
            await permissionsApi.assignGroupsToUser(selectedSubordinate.id, selectedGroupIds);
            toast.success(t('groups.saveSuccess'));
            setIsAssignGroupModalOpen(false);
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: unknown) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    const handleGrantDirectPermission = async (permId: string) => {
        if (!selectedSubordinate) return;
        try {
            await permissionsApi.grantUserPermission(selectedSubordinate.id, permId, grantExpiresAt || undefined);
            toast.success('Permissão atribuída com sucesso');
            setIsGrantModalOpen(false);
            setGrantExpiresAt('');
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: unknown) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex gap-4 items-end">
                <div className="flex-1">
                    <Input
                        label={t('team.searchLabel')}
                        placeholder={t('team.searchPlaceholder')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadSubordinates(1)}
                        rightIcon={<Search size={18} />}
                    />
                </div>
                <Button onClick={() => loadSubordinates(1)} disabled={loading}>{t('common:search')}</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="col-span-1">
                    <Card>
                        <h3 className="text-lg font-medium mb-4">{t('team.myTeam')}</h3>
                        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                            {subordinates.map(user => (
                                <div
                                    key={user.id}
                                    onClick={() => handleSelectSubordinate(user)}
                                    className={`p-3 rounded-md cursor-pointer border ${selectedSubordinate?.id === user.id ? 'bg-primary-50 border-primary-500' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                                >
                                    <p className="font-medium">{user.fullName}</p>
                                    <p className="text-sm text-gray-500">{user.jobTitle || t('team.noJobTitle')}</p>
                                </div>
                            ))}
                            {subordinates.length === 0 && !loading && (
                                <p className="text-gray-500 text-sm">{t('team.noSubordinates')}</p>
                            )}
                        </div>

                        {pagination.total > pagination.limit && (
                            <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100">
                                <Button variant="secondary" size="sm" disabled={pagination.page === 1 || loading} onClick={() => loadSubordinates(pagination.page - 1)}>
                                    Anterior
                                </Button>
                                <span className="text-xs text-gray-400">Pág {pagination.page} de {pagination.lastPage}</span>
                                <Button variant="secondary" size="sm" disabled={pagination.page === pagination.lastPage || loading} onClick={() => loadSubordinates(pagination.page + 1)}>
                                    Próximo
                                </Button>
                            </div>
                        )}
                    </Card>
                </div>

                <div className="col-span-2">
                    {selectedSubordinate ? (
                        <Card>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-medium">
                                    {t('team.permissionsOf', { name: selectedSubordinate.fullName })}
                                </h3>
                            </div>

                            <Tabs
                                tabs={[
                                    { id: 'direct', label: 'Permissões Diretas' },
                                    { id: 'groups', label: t('groups.userGroups') }
                                ]}
                                activeTab={activeSubTab}
                                onChange={setActiveSubTab}
                            />

                            <div className="mt-4">
                                {activeSubTab === 'direct' && (
                                    <div className="space-y-4">
                                        <div className="flex justify-end pr-2">
                                            <Button size="sm" onClick={() => setIsGrantModalOpen(true)}>
                                                <Plus size={16} className="mr-1" /> Adicionar Permissão
                                            </Button>
                                        </div>
                                        <DataTable
                                            keyExtractor={(item) => item.id || item.permissionId}
                                            columns={[
                                                { header: t('table.name'), cell: (row) => row.permission?.name },
                                                { header: t('table.expiresAt'), cell: (row) => row.expiresAt ? new Date(row.expiresAt).toLocaleDateString() : (row.isFromGroup ? '-' : t('common:permanent')) },
                                                {
                                                    header: t('table.actions'),
                                                    cell: (row) => (
                                                        <div className="flex gap-2">
                                                            {row.isFromGroup ? (
                                                                <Badge variant="success">Grupo: {row.groupName}</Badge>
                                                            ) : (
                                                                <>
                                                                    <Button size="sm" variant="secondary" onClick={() => handleEditClick(row)}><Edit size={16} /></Button>
                                                                    <Button size="sm" variant="danger" onClick={() => { setPermissionToRevoke(row); setIsRevokeModalOpen(true); }}><Trash2 size={16} /></Button>
                                                                </>
                                                            )}
                                                        </div>
                                                    )
                                                }
                                            ]}
                                            data={subordinatePermissions}
                                            loading={loading}
                                        />
                                    </div>
                                )}

                                {activeSubTab === 'groups' && (
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <p className="text-sm text-gray-500">O usuário herda permissões dos grupos abaixo:</p>
                                            <Button size="sm" onClick={() => setIsAssignGroupModalOpen(true)}>
                                                <Plus size={16} className="mr-1" /> {t('groups.manageUsers')}
                                            </Button>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {userGroups.map(g => (
                                                <Badge key={g.id} variant="success" className="px-3 py-1">
                                                    {g.name}
                                                </Badge>
                                            ))}
                                            {userGroups.length === 0 && (
                                                <p className="text-sm text-gray-400 italic">Nenhum grupo atribuído.</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Card>
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-lg p-10">
                            {t('team.selectSubordinate')}
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <Modal
                title={t('team.editModalTitle')}
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>{t('common:cancel')}</Button><Button onClick={handleSaveEdit}>{t('common:save')}</Button></div>}
            >
                <div className="space-y-4">
                    <p>{t('team.editing')}: <strong>{editingPermission?.permission?.name}</strong></p>
                    <div className="flex items-center gap-2">
                        <input type="checkbox" id="edit-p" checked={isPermanent} onChange={(e) => setIsPermanent(e.target.checked)} />
                        <label htmlFor="edit-p" className="text-sm">{t('team.permanentAccess')}</label>
                    </div>
                    {!isPermanent && <DatePicker label={t('team.newExpirationDate')} value={editExpiresAt} onChange={setEditExpiresAt} minDate={new Date()} />}
                </div>
            </Modal>

            <Modal
                title={t('team.revokeModalTitle')}
                isOpen={isRevokeModalOpen}
                onClose={() => setIsRevokeModalOpen(false)}
                footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsRevokeModalOpen(false)}>{t('common:cancel')}</Button><Button variant="danger" onClick={handleConfirmRevoke}>{t('common:confirm')}</Button></div>}
            >
                <p>{t('team.revokeMessage', { permission: permissionToRevoke?.permission?.name, user: selectedSubordinate?.fullName })}</p>
            </Modal>

            {/* Assign Groups Modal */}
            <Modal
                title={t('groups.assignToUser')}
                isOpen={isAssignGroupModalOpen}
                onClose={() => setIsAssignGroupModalOpen(false)}
                footer={<div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setIsAssignGroupModalOpen(false)}>{t('common:cancel')}</Button><Button onClick={handleSaveUserGroups}>{t('common:save')}</Button></div>}
            >
                <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                    {allAvailableGroups.map(group => (
                        <label key={group.id} className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={selectedGroupIds.includes(group.id)}
                                onChange={e => {
                                    if (e.target.checked) setSelectedGroupIds([...selectedGroupIds, group.id]);
                                    else setSelectedGroupIds(selectedGroupIds.filter(id => id !== group.id));
                                }}
                            />
                            <div className="flex flex-col">
                                <span className="font-medium text-sm">{group.name}</span>
                                <span className="text-xs text-gray-400">{group.description}</span>
                            </div>
                        </label>
                    ))}
                </div>
            </Modal>

            {/* Grant Permission Modal */}
            <Modal
                title="Atribuir Permissão Direta"
                isOpen={isGrantModalOpen}
                onClose={() => setIsGrantModalOpen(false)}
                size="lg"
            >
                <div className="space-y-4">
                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <DatePicker
                                label="Validar até (Opcional)"
                                value={grantExpiresAt}
                                onChange={setGrantExpiresAt}
                                minDate={new Date()}
                            />
                        </div>
                    </div>
                    <Input
                        placeholder="Buscar permissão por nome ou descrição..."
                        value={grantSearchQuery}
                        onChange={e => setGrantSearchQuery(e.target.value)}
                        rightIcon={<Search size={18} />}
                    />
                    <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto">
                        {allPermissions
                            .filter(p => !subordinatePermissions.some(up => up.permissionId === p.id && !up.isFromGroup))
                            .filter(p =>
                                p.name.toLowerCase().includes(grantSearchQuery.toLowerCase()) ||
                                p.id.toLowerCase().includes(grantSearchQuery.toLowerCase()) ||
                                p.description?.toLowerCase().includes(grantSearchQuery.toLowerCase())
                            )
                            .map(perm => (
                                <div key={perm.id} className="flex justify-between items-center p-3 border rounded-lg hover:bg-gray-50">
                                    <div className="flex flex-col">
                                        <span className="font-medium text-sm">{perm.name}</span>
                                        <span className="text-xs text-gray-400">{perm.module} - {perm.id}</span>
                                        {perm.description && <span className="text-xs text-gray-500 italic mt-1">{perm.description}</span>}
                                    </div>
                                    <Button size="sm" onClick={() => handleGrantDirectPermission(perm.id)}>
                                        Atribuir
                                    </Button>
                                </div>
                            ))
                        }
                    </div>
                </div>
            </Modal>
        </div>
    );
};
