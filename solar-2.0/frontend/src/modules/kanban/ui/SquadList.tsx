import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Pencil, Users, Trash2, Calendar } from 'lucide-react';
import { DataTable, PageHeader, Button, Modal, useToast } from '../../../core/ui';
import { kanbanApi, type Squad } from '../api/kanbanApi';
import { SquadMembersModal } from './SquadMembersModal';
import { SprintListModal } from './SprintListModal';
import { extractErrorMessage } from '../../../core/utils/error';

export const SquadList = () => {
    const { t } = useTranslation(['kanban', 'common']);
    const navigate = useNavigate();
    const { success, error: showError } = useToast();

    const [squads, setSquads] = useState<Squad[]>([]);
    const [loading, setLoading] = useState(true);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, lastPage: 1 });
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedSquad, setSelectedSquad] = useState<Squad | null>(null);
    const [membersModalOpen, setMembersModalOpen] = useState(false);
    const [sprintsModalOpen, setSprintsModalOpen] = useState(false);

    const fetchSquads = async (page = 1) => {
        try {
            setLoading(true);
            const response = await kanbanApi.getAllSquads({ page, limit: pagination.limit });
            setSquads(response.data);
            setPagination({
                page: response.meta.page,
                limit: response.meta.limit,
                total: response.meta.total,
                lastPage: response.meta.lastPage,
            });
        } catch (err) {
            showError(extractErrorMessage(err, t));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSquads();
    }, []);

    const handleDelete = async () => {
        if (!selectedSquad) return;
        try {
            await kanbanApi.deleteSquad(selectedSquad.id);
            success(t('kanban:squad.deleteSuccess'));
            setDeleteModalOpen(false);
            setSelectedSquad(null);
            fetchSquads(pagination.page);
        } catch (err) {
            showError(extractErrorMessage(err, t));
        }
    };

    const openDeleteModal = (squad: Squad) => {
        setSelectedSquad(squad);
        setDeleteModalOpen(true);
    };

    const openMembersModal = (squad: Squad) => {
        setSelectedSquad(squad);
        setMembersModalOpen(true);
    };

    const openSprintsModal = (squad: Squad) => {
        setSelectedSquad(squad);
        setSprintsModalOpen(true);
    };

    const columns = [
        {
            header: t('kanban:squad.name'),
            accessorKey: 'name' as const,
        },
        {
            header: t('kanban:squad.objective'),
            cell: (row: Squad) => row.objective || '-',
        },
        {
            header: t('kanban:squad.membersCount'),
            cell: (row: Squad) => row.membersCount ?? 0,
        },
        {
            header: t('common:actions'),
            stickyRight: true,
            cell: (row: Squad) => (
                <div className="flex gap-2">
                    <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/kanban/squads/${row.id}/edit`); }}
                        className="p-1 hover:bg-gray-100 rounded"
                        title={t('common:edit')}
                    >
                        <Pencil size={16} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); openMembersModal(row); }}
                        className="p-1 hover:bg-gray-100 rounded"
                        title={t('kanban:squad.manageMembers')}
                    >
                        <Users size={16} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); openSprintsModal(row); }}
                        className="p-1 hover:bg-gray-100 rounded text-blue-600"
                        title={t('kanban:squad.manageSprints')}
                    >
                        <Calendar size={16} />
                    </button>
                    <button
                        onClick={(e) => { e.stopPropagation(); openDeleteModal(row); }}
                        className="p-1 hover:bg-gray-100 rounded text-red-500"
                        title={t('common:delete')}
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="p-6">
            <PageHeader
                title={t('kanban:squad.title')}
                action={
                    <Button onClick={() => navigate('/kanban/squads/new')}>
                        <Plus size={16} className="mr-2" />
                        {t('kanban:squad.new')}
                    </Button>
                }
            />

            <DataTable
                columns={columns}
                data={squads}
                keyExtractor={(item) => item.id}
                loading={loading}
                pagination={{
                    page: pagination.page,
                    total: pagination.total,
                    limit: pagination.limit,
                    onNext: () => fetchSquads(pagination.page + 1),
                    onPrev: () => fetchSquads(pagination.page - 1),
                }}
            />

            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                title={t('kanban:squad.deleteTitle')}
                size="sm"
            >
                <div className="space-y-6">
                    <p className="text-gray-600">
                        {t('kanban:squad.deleteMessage', { name: selectedSquad?.name })}
                    </p>
                    <div className="flex justify-end gap-3">
                        <Button variant="ghost" onClick={() => setDeleteModalOpen(false)}>
                            {t('common:cancel')}
                        </Button>
                        <Button variant="danger" onClick={handleDelete}>
                            {t('common:delete')}
                        </Button>
                    </div>
                </div>
            </Modal>

            {selectedSquad && (
                <SquadMembersModal
                    isOpen={membersModalOpen}
                    onClose={() => {
                        setMembersModalOpen(false);
                        setSelectedSquad(null);
                        fetchSquads(pagination.page);
                    }}
                    squadId={selectedSquad.id}
                    squadName={selectedSquad.name}
                />
            )}

            {selectedSquad && (
                <SprintListModal
                    isOpen={sprintsModalOpen}
                    onClose={() => {
                        setSprintsModalOpen(false);
                        setSelectedSquad(null);
                    }}
                    squadId={selectedSquad.id}
                    squadName={selectedSquad.name}
                />
            )}
        </div>
    );
};

