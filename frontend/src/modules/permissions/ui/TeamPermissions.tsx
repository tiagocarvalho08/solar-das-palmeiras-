import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, DataTable, useToast, Input, Modal, DatePicker } from '../../../core/ui';
import { usersApi } from '../../users/api/usersApi';
import { extractErrorMessage } from '../../../core/utils/error'; // Import extractErrorMessage
import { permissionsApi } from '../api/permissionsApi';
import { Search, Edit, Trash2 } from 'lucide-react';
import type { User } from '../../users/api/usersApi';
import type { UserPermission } from '../api/permissionsApi';

export const TeamPermissions: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const [subordinates, setSubordinates] = useState<User[]>([]);
    const [selectedSubordinate, setSelectedSubordinate] = useState<User | null>(null);
    const [subordinatePermissions, setSubordinatePermissions] = useState<UserPermission[]>([]);

    // Search
    const [searchQuery, setSearchQuery] = useState('');

    // Edit Modal
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingPermission, setEditingPermission] = useState<UserPermission | null>(null);
    const [editExpiresAt, setEditExpiresAt] = useState('');
    const [isPermanent, setIsPermanent] = useState(false);

    // Revoke Modal
    const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
    const [permissionToRevoke, setPermissionToRevoke] = useState<UserPermission | null>(null);

    useEffect(() => {
        loadSubordinates();
    }, []);

    const loadSubordinates = async () => {
        setLoading(true);
        try {
            const res = await usersApi.getSubordinates({ q: searchQuery });
            setSubordinates(res.data);
            setSelectedSubordinate(null);
            setSubordinatePermissions([]);
        } catch (error) {
            console.error(error);
            toast.error('Erro ao carregar subordinados');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectSubordinate = async (user: User) => {
        setSelectedSubordinate(user);
        setLoading(true);
        try {
            const res = await permissionsApi.getUserPermissions(user.id);
            setSubordinatePermissions(res || []);
        } catch (error) {
            console.error(error);
            toast.error('Erro ao carregar permissões do usuário');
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
            // Refresh
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: any) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    const handleRevokeClick = (perm: UserPermission) => {
        setPermissionToRevoke(perm);
        setIsRevokeModalOpen(true);
    };

    const handleConfirmRevoke = async () => {
        if (!selectedSubordinate || !permissionToRevoke) return;
        try {
            await permissionsApi.revokeUserPermission(selectedSubordinate.id, permissionToRevoke.permissionId);
            toast.success('Permissão revogada');
            setIsRevokeModalOpen(false);
            setPermissionToRevoke(null);
            // Refresh
            handleSelectSubordinate(selectedSubordinate);
        } catch (error: any) {
            toast.error(extractErrorMessage(error, t));
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex gap-4 items-end">
                <div className="flex-1">
                    <Input
                        label={t('team.searchLabel', 'Buscar Colaborador')}
                        placeholder={t('team.searchPlaceholder', 'Nome, email...')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && loadSubordinates()}
                        rightIcon={<Search size={18} />}
                    />
                </div>
                <Button onClick={loadSubordinates} disabled={loading}>{t('common:search')}</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* List of Subordinates */}
                <div className="col-span-1">
                    <Card>
                        <h3 className="text-lg font-medium mb-4">{t('team.myTeam', 'Minha Equipe')}</h3>
                        <div className="space-y-2 max-h-[500px] overflow-y-auto">
                            {subordinates.map(user => (
                                <div
                                    key={user.id}
                                    onClick={() => handleSelectSubordinate(user)}
                                    className={`p-3 rounded-md cursor-pointer border ${selectedSubordinate?.id === user.id ? 'bg-primary-50 border-primary-500' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                                >
                                    <p className="font-medium">{user.fullName}</p>
                                    <p className="text-sm text-gray-500">{user.jobTitle || t('team.noJobTitle', 'Sem cargo')}</p>
                                </div>
                            ))}
                            {subordinates.length === 0 && !loading && (
                                <p className="text-gray-500 text-sm">{t('team.noSubordinates', 'Nenhum subordinado encontrado.')}</p>
                            )}
                        </div>
                    </Card>
                </div>

                {/* Permissions of Selected User */}
                <div className="col-span-2">
                    {selectedSubordinate ? (
                        <Card>
                            <h3 className="text-lg font-medium mb-4">
                                {t('team.permissionsOf', 'Permissões de {{name}}', { name: selectedSubordinate.fullName })}
                            </h3>
                            <DataTable
                                keyExtractor={(item) => item.id}
                                columns={[
                                    { header: t('table.name'), cell: (row) => row.permission?.name },
                                    { header: t('table.expiresAt'), cell: (row) => row.expiresAt ? new Date(row.expiresAt).toLocaleDateString() : t('common:permanent', 'Permanente') },
                                    {
                                        header: t('table.actions'),
                                        cell: (row) => (
                                            <div className="flex gap-2">
                                                <Button size="sm" variant="secondary" onClick={() => handleEditClick(row)}>
                                                    <Edit size={16} />
                                                </Button>
                                                <Button size="sm" variant="danger" onClick={() => handleRevokeClick(row)}>
                                                    <Trash2 size={16} />
                                                </Button>
                                            </div>
                                        )
                                    }
                                ]}
                                data={subordinatePermissions}
                                loading={loading}
                            />
                        </Card>
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-400 border-2 border-dashed border-gray-200 rounded-lg p-10">
                            {t('team.selectSubordinate', 'Selecione um colaborador para gerenciar suas permissões')}
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Modal */}
            <Modal
                title={t('team.editModalTitle', 'Editar Validade da Permissão')}
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button onClick={handleSaveEdit}>{t('common:save')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p>{t('team.editing', 'Editando')}: <strong>{editingPermission?.permission?.name}</strong></p>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="edit-permanent"
                            checked={isPermanent}
                            onChange={(e) => setIsPermanent(e.target.checked)}
                        />
                        <label htmlFor="edit-permanent" className="text-sm">{t('team.permanentAccess', 'Acesso Permanente')}</label>
                    </div>
                    {!isPermanent && (
                        <DatePicker
                            label={t('team.newExpirationDate', 'Nova Data de Expiração')}
                            value={editExpiresAt}
                            onChange={setEditExpiresAt}
                            minDate={new Date()}
                        />
                    )}
                </div>
            </Modal>

            {/* Revoke Confirmation Modal */}
            <Modal
                title={t('team.revokeModalTitle', 'Confirmar Revogação')}
                isOpen={isRevokeModalOpen}
                onClose={() => setIsRevokeModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsRevokeModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button variant="danger" onClick={handleConfirmRevoke}>{t('team.confirmRevoke', 'Confirmar Revogação')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p>
                        {t('team.revokeMessage', 'Tem certeza que deseja revogar a permissão {{permission}} de {{user}}?', {
                            permission: permissionToRevoke?.permission?.name,
                            user: selectedSubordinate?.fullName
                        })}
                    </p>
                    <p className="text-sm text-gray-500">{t('team.revokeWarning', 'Esta ação removerá o acesso imediatamente.')}</p>
                </div>
            </Modal>
        </div>
    );
};
