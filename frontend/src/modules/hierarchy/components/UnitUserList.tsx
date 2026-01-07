import React, { useState, useEffect } from 'react';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import { usersApi } from '../../users/api/usersApi';
import type { User } from '../../users/api/usersApi';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Button } from '../../../core/ui/Button';
import { Modal } from '../../../core/ui/Modal';
import { useToast } from '../../../core/ui/toast';
import { Trash2, Plus } from 'lucide-react';
import { useUI } from '../../../core/contexts/UIContext';
import { Badge } from '../../../core/ui/Badge';
import { AsyncSelect } from '../../../core/ui/AsyncSelect';

interface UnitUserListProps {
    unitId: string;
}

export const UnitUserList: React.FC<UnitUserListProps> = ({ unitId }) => {
    const { success, error } = useToast();
    const { confirm } = useUI();
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Add Modal State
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedUsersToAdd, setSelectedUsersToAdd] = useState<User[]>([]);
    // Removed unused manual search states

    useEffect(() => {
        loadUsers();
    }, [unitId]);

    const loadUsers = async () => {
        setLoading(true);
        try {
            const data = await OrganizationalUnitApi.getUsers(unitId);
            setUsers(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveUser = async (userId: string) => {
        const confirmed = await confirm({
            title: 'Remover Usuário',
            description: 'Deseja remover este usuário da unidade?',
            variant: 'danger'
        });

        if (confirmed) {
            try {
                await OrganizationalUnitApi.removeUsers(unitId, [userId]);
                success('Usuário removido com sucesso');
                loadUsers();
            } catch (err) {
                error('Erro ao remover usuário');
            }
        }
    };

    const handleAddUsers = async () => {
        try {
            await OrganizationalUnitApi.addUsers(unitId, selectedUsersToAdd.map(u => u.id));
            success('Usuários adicionados com sucesso');
            setIsAddModalOpen(false);
            setSelectedUsersToAdd([]);
            loadUsers();
        } catch (err) {
            error('Erro ao adicionar usuários');
        }
    };

    const columns: ColumnDef<any>[] = [
        { header: 'Nome', accessorKey: 'fullName' },
        { header: 'Email', accessorKey: 'personalEmail' },
        {
            header: 'Status',
            accessorKey: 'status',
            cell: (row) => <Badge variant={row.status === 'ACTIVE' ? 'success' : 'neutral'}>{row.status}</Badge>
        },
        {
            header: 'Ações',
            accessorKey: 'id',
            cell: (row) => (
                <Button
                    variant="ghost"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => handleRemoveUser(row.id)}
                >
                    <Trash2 size={16} />
                </Button>
            ),
            className: 'text-right'
        }
    ];

    return (
        <div>
            <div className="flex justify-end mb-4">
                <Button onClick={() => setIsAddModalOpen(true)} icon={<Plus size={16} />}>
                    Adicionar Colaborador
                </Button>
            </div>

            <DataTable
                data={users}
                columns={columns}
                loading={loading}
                keyExtractor={(u) => u.id}
                emptyMessage="Nenhum colaborador nesta unidade"
            />

            <Modal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                title="Adicionar Colaboradores"
            >
                <div className="space-y-4">
                    <AsyncSelect<User>
                        placeholder="Buscar usuário para adicionar..."
                        value={null}
                        onChange={(user) => {
                            if (user && !selectedUsersToAdd.some(u => u.id === user.id)) {
                                setSelectedUsersToAdd([...selectedUsersToAdd, user]);
                            }
                        }}
                        loadOptions={async (q) => {
                            if (!q || q.length < 2) return [];
                            const res = await usersApi.getAll({ q, limit: 10 });
                            return res.data;
                        }}
                        getOptionLabel={(u) => u.fullName}
                        getOptionValue={(u) => u.id}
                        renderOption={(u) => (
                            <div>
                                <div className="font-medium">{u.fullName}</div>
                                <div className="text-xs text-gray-500">{u.personalEmail}</div>
                            </div>
                        )}
                    />

                    {/* Selected Users List */}
                    {selectedUsersToAdd.length > 0 && (
                        <div className="border border-gray-100 rounded-md p-2 space-y-2 max-h-40 overflow-y-auto">
                            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider px-2">Selecionados</div>
                            {selectedUsersToAdd.map(user => (
                                <div key={user.id} className="flex justify-between items-center bg-gray-50 px-3 py-2 rounded text-sm">
                                    <div className="flex flex-col">
                                        <span className="font-medium">{user.fullName}</span>
                                        <span className="text-xs text-gray-500">{user.personalEmail}</span>
                                    </div>
                                    <button
                                        onClick={() => setSelectedUsersToAdd(prev => prev.filter(u => u.id !== user.id))}
                                        className="text-red-500 hover:text-red-700"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-4">
                        <Button variant="secondary" onClick={() => setIsAddModalOpen(false)}>Cancelar</Button>
                        <Button onClick={handleAddUsers} disabled={selectedUsersToAdd.length === 0}>
                            Adicionar ({selectedUsersToAdd.length})
                        </Button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
