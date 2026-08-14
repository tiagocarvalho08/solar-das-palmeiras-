import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UserMinus, UserPlus } from 'lucide-react';
import { Modal, Button, AsyncSelect, useToast } from '../../../core/ui';
import { kanbanApi, type SquadMember } from '../api/kanbanApi';
import { usersApi, type User } from '../../users/api/usersApi';
import { extractErrorMessage } from '../../../core/utils/error';

interface SquadMembersModalProps {
    isOpen: boolean;
    onClose: () => void;
    squadId: string;
    squadName: string;
}

export const SquadMembersModal = ({ isOpen, onClose, squadId, squadName }: SquadMembersModalProps) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();

    const [members, setMembers] = useState<SquadMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [adding, setAdding] = useState(false);

    const fetchMembers = async () => {
        try {
            setLoading(true);
            const data = await kanbanApi.getSquadMembers(squadId);
            setMembers(data);
        } catch (err) {
            showError(extractErrorMessage(err, t));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchMembers();
        }
    }, [isOpen, squadId]);

    const loadUserOptions = async (inputValue: string): Promise<User[]> => {
        try {
            const response = await usersApi.getAll({ q: inputValue, limit: 10 });
            // Filtrar usuários que já são membros
            const memberUserIds = members.map((m) => m.userId);
            return response.data.filter((user) => !memberUserIds.includes(user.id));
        } catch {
            return [];
        }
    };

    const handleAddMember = async () => {
        if (!selectedUser) return;

        try {
            setAdding(true);
            await kanbanApi.addMember(squadId, { userId: selectedUser.id });
            success(t('kanban:squad.memberAdded'));
            setSelectedUser(null);
            fetchMembers();
        } catch (err) {
            showError(extractErrorMessage(err, t));
        } finally {
            setAdding(false);
        }
    };

    const handleRemoveMember = async (userId: string) => {
        try {
            await kanbanApi.removeMember(squadId, userId);
            success(t('kanban:squad.memberRemoved'));
            fetchMembers();
        } catch (err) {
            showError(extractErrorMessage(err, t));
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('kanban:squad.membersTitle', { name: squadName })}
            size="lg"
        >
            <div className="space-y-6">
                {/* Adicionar membro */}
                <div className="flex gap-2">
                    <div className="flex-1">
                        <AsyncSelect<User>
                            loadOptions={loadUserOptions}
                            value={selectedUser}
                            onChange={(user) => setSelectedUser(user)}
                            getOptionLabel={(user) => `${user.fullName} (${user.personalEmail})`}
                            getOptionValue={(user) => user.id}
                            placeholder={t('kanban:squad.searchUser')}
                        />
                    </div>
                    <Button onClick={handleAddMember} disabled={!selectedUser || adding}>
                        <UserPlus size={16} className="mr-2" />
                        {t('kanban:squad.addMember')}
                    </Button>
                </div>

                {/* Lista de membros */}
                <div className="border rounded-lg overflow-hidden">
                    {loading ? (
                        <div className="p-4 text-center">{t('common:loading')}</div>
                    ) : members.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">
                            {t('kanban:squad.noMembers')}
                        </div>
                    ) : (
                        <ul className="divide-y">
                            {members.map((member) => (
                                <li
                                    key={member.id}
                                    className="p-4 flex items-center justify-between hover:bg-gray-50"
                                >
                                    <div>
                                        <p className="font-medium">{member.user?.fullName}</p>
                                        <p className="text-sm text-gray-500">
                                            {member.user?.personalEmail}
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleRemoveMember(member.userId)}
                                        className="p-2 text-red-500 hover:bg-red-50 rounded"
                                        title={t('kanban:squad.removeMember')}
                                    >
                                        <UserMinus size={18} />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {/* Fechar */}
                <div className="flex justify-end">
                    <Button variant="secondary" onClick={onClose}>
                        {t('common:close')}
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
