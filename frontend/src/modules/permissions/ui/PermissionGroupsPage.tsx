import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, Card, Button, DataTable, Modal, Input, TextArea, Badge, useToast, Select } from '../../../core/ui';
import { permissionsApi } from '../api/permissionsApi';
import type { Permission } from '../api/permissionsApi';
import { Plus, Edit, Trash2, Shield, Menu } from 'lucide-react';
import { extractErrorMessage } from '../../../core/utils/error';
import { MenuGroupMenuModal } from './MenuGroupMenuModal';

interface PermissionGroup {
    id: string;
    name: string;
    description: string;
    status: 'ACTIVE' | 'INACTIVE';
    permissions: Permission[];
}

export const PermissionGroupsPage: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const { success, error: showError } = useToast();

    const [groups, setGroups] = useState<PermissionGroup[]>([]);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(false);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, lastPage: 1 });
    const [searchQuery, setSearchQuery] = useState('');

    // Modals
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isPermModalOpen, setIsPermModalOpen] = useState(false);
    const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<PermissionGroup | null>(null);

    // Form State
    const [formData, setFormData] = useState({ name: '', description: '', status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' });
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
    const [permSearchQuery, setPermSearchQuery] = useState('');

    const loadGroups = useCallback(async (pageVal = pagination.page) => {
        setLoading(true);
        try {
            const res = await permissionsApi.getGroups({ page: pageVal, limit: pagination.limit, q: searchQuery });
            setGroups(res.data || []);
            setPagination(prev => ({
                ...prev,
                page: res.meta.page,
                limit: res.meta.limit,
                total: res.meta.total,
                lastPage: res.meta.lastPage
            }));
        } catch {
            showError(t('common:errors.loadData'));
        } finally {
            setLoading(false);
        }
    }, [pagination.limit, searchQuery, showError, t]);

    const loadAllPermissions = useCallback(async () => {
        try {
            const res = await permissionsApi.getPermissions({ limit: 1000 }); // Get all for selection
            setAllPermissions(res.data || []);
        } catch {
            console.error('Failed to load permissions list');
        }
    }, []);

    useEffect(() => {
        loadGroups(1);
        loadAllPermissions();
    }, [loadGroups, loadAllPermissions]);

    const handleCreateOrUpdate = async () => {
        try {
            if (selectedGroup) {
                await permissionsApi.updateGroup(selectedGroup.id, formData);
                success(t('groups.saveSuccess'));
            } else {
                await permissionsApi.createGroup(formData);
                success(t('groups.saveSuccess'));
            }
            setIsFormModalOpen(false);
            loadGroups();
        } catch (error: unknown) {
            showError(extractErrorMessage(error, t));
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm(t('groups.confirmDelete'))) return;
        try {
            await permissionsApi.deleteGroup(id);
            success(t('groups.deleteSuccess'));
            loadGroups();
        } catch (error: unknown) {
            showError(extractErrorMessage(error, t));
        }
    };

    const openPermModal = (group: PermissionGroup) => {
        setSelectedGroup(group);
        setSelectedPermissions(group.permissions?.map(p => p.id) || []);
        setIsPermModalOpen(true);
    };

    const openMenuModal = (group: PermissionGroup) => {
        setSelectedGroup(group);
        setIsMenuModalOpen(true);
    };

    const handleSavePermissions = async () => {
        if (!selectedGroup) return;
        try {
            const group = await permissionsApi.getGroup(selectedGroup.id);
            const currentIds = group.permissions.map((p: Permission) => p.id);

            const toAdd = selectedPermissions.filter(id => !currentIds.includes(id));
            const toRemove = currentIds.filter((id: string) => !selectedPermissions.includes(id));

            if (toAdd.length > 0) await permissionsApi.addGroupPermissions(selectedGroup.id, toAdd);
            for (const id of toRemove) {
                await permissionsApi.removeGroupPermission(selectedGroup.id, id);
            }

            success(t('groups.saveSuccess'));
            setIsPermModalOpen(false);
            loadGroups();
        } catch (error: unknown) {
            showError(extractErrorMessage(error, t));
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('groups.title')}
                subtitle="Gerencie perfis de acesso e agrupe permissões"
                action={
                    <Button onClick={() => {
                        setSelectedGroup(null);
                        setFormData({ name: '', description: '', status: 'ACTIVE' });
                        setIsFormModalOpen(true);
                    }}>
                        <Plus size={18} className="mr-2" />
                        {t('groups.newGroup')}
                    </Button>
                }
            />

            <Card>
                <div className="p-4 border-b border-gray-100">
                    <Input
                        placeholder={t('table.searchPlaceholder')}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && loadGroups(1)}
                    />
                </div>

                <DataTable
                    keyExtractor={item => item.id}
                    columns={[
                        { header: t('groups.name'), accessorKey: 'name' },
                        { header: t('groups.description'), accessorKey: 'description' },
                        {
                            header: t('groups.status'),
                            cell: (row) => (
                                <Badge variant={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                                    {row.status}
                                </Badge>
                            )
                        },
                        {
                            header: t('table.actions'),
                            stickyRight: true,
                            cell: (row) => (
                                <div className="flex gap-2">
                                    <Button size="sm" variant="secondary" onClick={() => openPermModal(row)} title={t('groups.permissions')}>
                                        <Shield size={16} />
                                    </Button>
                                    <Button size="sm" variant="secondary" onClick={() => openMenuModal(row)} title="Configurar Menu">
                                        <Menu size={16} />
                                    </Button>
                                    <Button size="sm" variant="secondary" onClick={() => {
                                        setSelectedGroup(row);
                                        setFormData({ name: row.name, description: row.description, status: row.status });
                                        setIsFormModalOpen(true);
                                    }}>
                                        <Edit size={16} />
                                    </Button>
                                    <Button size="sm" variant="danger" onClick={() => handleDelete(row.id)}>
                                        <Trash2 size={16} />
                                    </Button>
                                </div>
                            )
                        }
                    ]}
                    data={groups}
                    loading={loading}
                    pagination={{
                        page: pagination.page,
                        total: pagination.total,
                        limit: pagination.limit,
                        onNext: () => loadGroups(pagination.page + 1),
                        onPrev: () => loadGroups(pagination.page - 1)
                    }}
                />
            </Card>

            {/* Form Modal */}
            <Modal
                title={selectedGroup ? t('groups.editGroup') : t('groups.newGroup')}
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsFormModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button onClick={handleCreateOrUpdate}>{t('common:save')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <Input
                        label={t('groups.name')}
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        required
                    />
                    <TextArea
                        label={t('groups.description')}
                        value={formData.description}
                        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData({ ...formData, description: e.target.value })}
                    />
                    <Select
                        label={t('groups.status')}
                        value={formData.status}
                        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormData({ ...formData, status: e.target.value as 'ACTIVE' | 'INACTIVE' })}
                        options={[
                            { label: 'Ativo', value: 'ACTIVE' },
                            { label: 'Inativo', value: 'INACTIVE' }
                        ]}
                    />
                </div>
            </Modal>

            {/* Permissions Modal */}
            <Modal
                title={t('groups.permissions') + `: ${selectedGroup?.name}`}
                isOpen={isPermModalOpen}
                onClose={() => setIsPermModalOpen(false)}
                size="lg"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsPermModalOpen(false)}>{t('common:cancel')}</Button>
                        <Button onClick={handleSavePermissions}>{t('common:confirm')}</Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-500">Selecione as permissões que este grupo deve possuir.</p>
                    <Input
                        placeholder="Buscar permissão..."
                        value={permSearchQuery}
                        onChange={e => setPermSearchQuery(e.target.value)}
                        className="mb-2"
                    />
                    <div className="grid grid-cols-2 gap-4 max-h-[400px] overflow-y-auto p-2">
                        {allPermissions
                            .filter(perm =>
                                perm.name.toLowerCase().includes(permSearchQuery.toLowerCase()) ||
                                perm.id.toLowerCase().includes(permSearchQuery.toLowerCase()) ||
                                perm.description?.toLowerCase().includes(permSearchQuery.toLowerCase())
                            )
                            .map(perm => (
                                <label key={perm.id} className="flex items-center gap-3 p-2 rounded hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                                    <input
                                        type="checkbox"
                                        checked={selectedPermissions.includes(perm.id)}
                                        onChange={e => {
                                            if (e.target.checked) {
                                                setSelectedPermissions([...selectedPermissions, perm.id]);
                                            } else {
                                                setSelectedPermissions(selectedPermissions.filter(id => id !== perm.id));
                                            }
                                        }}
                                    />
                                    <div className="flex flex-col">
                                        <span className="text-sm font-medium">{perm.name}</span>
                                        <span className="text-xs text-gray-400">{perm.module} - {perm.id}</span>
                                        {perm.description && (
                                            <span className="text-[10px] text-gray-500 italic mt-0.5 line-clamp-1" title={perm.description}>
                                                {perm.description}
                                            </span>
                                        )}
                                    </div>
                                </label>
                            ))}
                    </div>
                </div>
            </Modal>

            {isMenuModalOpen && selectedGroup && (
                <MenuGroupMenuModal
                    isOpen={isMenuModalOpen}
                    onClose={() => {
                        setIsMenuModalOpen(false);
                        setSelectedGroup(null);
                    }}
                    groupId={selectedGroup.id}
                    groupName={selectedGroup.name}
                />
            )}
        </div>
    );
};
