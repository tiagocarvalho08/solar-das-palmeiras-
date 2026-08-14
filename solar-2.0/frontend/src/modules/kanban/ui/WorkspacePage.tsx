import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Squad, Sprint, SprintMetrics } from '../api/kanbanApi';
import { KanbanBoard } from './KanbanBoard';
import { SquadChat } from './SquadChat';
import { BurndownChart } from './BurndownChart';
import { MessageSquare, ChevronDown, Activity, Calendar, Award, AlertCircle, Settings, Users, Tag } from 'lucide-react';
import { Menu, Transition } from '@headlessui/react';
import { useAuth } from '../../auth/context/AuthContext';
import { Plus, Trash2 } from 'lucide-react';
import { SprintListModal } from './SprintListModal';
import { KanbanTrashModal } from './KanbanTrashModal';
import { LaneListModal } from './LaneListModal';
import { SquadMembersModal } from './SquadMembersModal';
import { KanbanFiltersBar, type KanbanFilters } from './KanbanFiltersBar';
import type { SquadMember } from '../api/kanbanApi';
import { Filter as FilterIcon } from 'lucide-react';

export const WorkspacePage: React.FC = () => {
    const { squadId: routeSquadId } = useParams<{ squadId: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation(['kanban', 'common']);
    const { error } = useToast();
    const { user } = useAuth();

    const [squads, setSquads] = useState<Squad[]>([]);
    const [selectedSquad, setSelectedSquad] = useState<Squad | null>(null);
    const [sprints, setSprints] = useState<Sprint[]>([]);
    const [selectedSprint, setSelectedSprint] = useState<Sprint | null>(null);
    const [metrics, setMetrics] = useState<SprintMetrics | null>(null);

    // Chat State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isChatPinned, setIsChatPinned] = useState(false);
    const [showBurndown, setShowBurndown] = useState(false);
    const [lastReadAt, setLastReadAt] = useState<Date | null>(null);
    const [hasUnread, setHasUnread] = useState(false);
    const [isSprintModalOpen, setIsSprintModalOpen] = useState(false);
    const [initialSprintForm, setInitialSprintForm] = useState(false);
    const [sprintToClose, setSprintToClose] = useState<Sprint | null>(null);

    // Modal States for Gear Menu
    const [isLaneModalOpen, setIsLaneModalOpen] = useState(false);
    const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
    const [isTrashModalOpen, setIsTrashModalOpen] = useState(false);
    const [kanbanRefreshKey, setKanbanRefreshKey] = useState(0);

    // Filters State
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [filters, setFilters] = useState<KanbanFilters>({ status: [] });
    const [members, setMembers] = useState<SquadMember[]>([]);

    // Initial Load: Squads
    useEffect(() => {
        const fetchSquads = async () => {
            try {
                const res = await kanbanApi.getAllSquads({ filters: JSON.stringify({ onlyMySquads: true }) });
                setSquads(res.data);

                if (res.data.length > 0) {
                    const targetId = routeSquadId || res.data[0].id;
                    const target = res.data.find(s => s.id === targetId) || res.data[0];
                    setSelectedSquad(target);
                    if (!routeSquadId) {
                        navigate(`/kanban/workspace/${target.id}`, { replace: true });
                    }
                }
            } catch (err) { error(t('common:error')); }
        };
        fetchSquads();
    }, []);

    // Load Sprints & Chat info when Squad Changes
    useEffect(() => {
        if (!selectedSquad) return;
        const fetchSprints = async () => {
            try {
                const res = await kanbanApi.getSprintsBySquadId(selectedSquad.id);
                setSprints(res);

                // Prioritize: Active > Open > First in list
                const active = res.find(s => s.isActive || s.status === 'active');
                const open = res.find(s => s.status === 'open');

                if (active) setSelectedSprint(active);
                else if (open) setSelectedSprint(open);
                else if (res.length > 0) setSelectedSprint(res[0]);
                else setSelectedSprint(null);
            } catch (err) { error(t('common:error')); }
        };

        const fetchChatStatus = async () => {
            if (!user) return;
            try {
                // 1. Get Member Info for Last Read
                const fetchedMembers = await kanbanApi.getSquadMembers(selectedSquad.id);
                setMembers(fetchedMembers);
                const me = fetchedMembers.find(m => m.userId === user.id);
                const MyLastRead = me?.lastReadChatAt ? new Date(me.lastReadChatAt) : null;
                setLastReadAt(MyLastRead);

                // 2. Check for latest message
                // This is a bit heavy, ideally we'd have a lighter endpoint
                const chat = await kanbanApi.getSquadChat(selectedSquad.id);
                if (chat.length > 0) {
                    const lastMsgTime = new Date(chat[chat.length - 1].createdAt); // Sorted ASC by backend
                    if (!MyLastRead || lastMsgTime > MyLastRead) {
                        setHasUnread(true);
                    } else {
                        setHasUnread(false);
                    }
                }
            } catch (err) { console.error('Failed to load chat status', err); }
        };

        fetchSprints();
        fetchChatStatus();
    }, [selectedSquad, user]);

    // Update URL if Squad Changed from Dropdown
    const handleSquadChange = (squad: Squad) => {
        setSelectedSquad(squad);
        navigate(`/kanban/workspace/${squad.id}`);
    };

    // Load Metrics when Sprint Changes
    useEffect(() => {
        if (!selectedSprint) {
            setMetrics(null);
            return;
        }
        const fetchMetrics = async () => {
            try {
                const data = await kanbanApi.getSprintMetrics(selectedSprint.id);
                setMetrics(data);
            } catch (err) { console.error(err); }
        };
        fetchMetrics();
    }, [selectedSprint]);

    const handleMarkRead = () => {
        setLastReadAt(new Date());
        setHasUnread(false);
    };

    // Move Cards State
    const [isMoveCardsOpen, setIsMoveCardsOpen] = useState(false);
    const [targetSprintId, setTargetSprintId] = useState('');
    const [movingCards, setMovingCards] = useState(false);

    const handleMoveCards = async () => {
        if (!selectedSprint || !targetSprintId) return;
        setMovingCards(true);
        try {
            // Find all cards in current sprint logic? 
            // The API moves by IDs. Or we need an API that moves ALL cards from sprint A to B.
            // My backend implementation takes `cardIds`. 
            // So Frontend must fetch cards first? 
            // Or I should have made backend accept `sourceSprintId`.
            // Given the task constraints, I will fetch lanes -> cards of closed sprint here, extract IDs, and send.

            const lanes = await kanbanApi.getLanesBySprintId(selectedSprint.id);
            const cardsPromises = lanes.map(l => kanbanApi.getCardsByLane(l.id));
            const cardsResults = await Promise.all(cardsPromises);
            const allCards = cardsResults.flat();
            const cardIds = allCards
                .filter(c => c.status !== 'DONE' && c.status !== 'CANCELED')
                .map(c => c.id);

            if (cardIds.length > 0) {
                await kanbanApi.moveCardsToSprint(targetSprintId, cardIds);
            }

            setIsMoveCardsOpen(false);
            window.location.reload(); // Simple refresh to show changes
        } catch (err) {
            error(t('common:error'));
        } finally {
            setMovingCards(false);
        }
    };

    return (
        <div className="flex h-full overflow-hidden" style={{ backgroundColor: 'var(--background-color)' }}>
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col overflow-hidden relative min-w-0">
                {/* Header / Toolbar */}
                <div className="bg-white border-b px-8 py-4 flex items-center justify-between shadow-sm z-10 shrink-0 h-16">
                    <div className="flex items-center gap-6">
                        {/* Squad Selector */}
                        <div className="relative shrink-0">
                            <Menu as="div" className="relative inline-block text-left">
                                <Menu.Button className="flex items-center gap-2 group">
                                    <span className="text-gray-500 text-xs uppercase font-bold tracking-wider">{t('kanban:squad.label')}:</span>
                                    <h1 className="text-xl font-bold text-gray-800 group-hover:text-blue-600 transition-colors flex items-center gap-1 truncate max-w-[200px]">
                                        {selectedSquad?.name || t('kanban:squad.select')} <ChevronDown size={16} />
                                    </h1>
                                </Menu.Button>
                                <Transition
                                    as={React.Fragment}
                                    enter="transition ease-out duration-100"
                                    enterFrom="transform opacity-0 scale-95"
                                    enterTo="transform opacity-100 scale-100"
                                    leave="transition ease-in duration-75"
                                    leaveFrom="transform opacity-100 scale-100"
                                    leaveTo="transform opacity-0 scale-95"
                                >
                                    <Menu.Items className="absolute left-0 mt-2 w-56 bg-white divide-y divide-gray-100 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                                        <div className="px-1 py-1 ">
                                            {squads.map(s => (
                                                <Menu.Item key={s.id}>
                                                    {({ active }) => (
                                                        <button
                                                            onClick={() => handleSquadChange(s)}
                                                            className={`${active ? 'bg-blue-500 text-white' : 'text-gray-900'
                                                                } group flex w-full items-center rounded-md px-2 py-2 text-sm`}
                                                        >
                                                            {s.name}
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                            ))}
                                        </div>
                                    </Menu.Items>
                                </Transition>
                            </Menu>
                        </div>

                        {/* Sprint Selector */}
                        {selectedSprint && (
                            <div className="relative border-l pl-6 shrink-0 hidden md:block">
                                <Menu as="div" className="relative inline-block text-left">
                                    <Menu.Button className="flex items-center gap-2 group">
                                        <span className="text-gray-500 text-xs uppercase font-bold tracking-wider">{t('kanban:sprint.label')}:</span>
                                        <h2 className="text-lg font-semibold text-gray-700 group-hover:text-blue-600 transition-colors flex items-center gap-1 truncate max-w-[200px]">
                                            {selectedSprint.name}
                                            {selectedSprint.isActive ? <span className="w-2 h-2 bg-green-500 rounded-full ml-1" title={t('kanban:sprint.active')}></span> : ''}
                                            <ChevronDown size={14} />
                                        </h2>
                                    </Menu.Button>
                                    <Transition
                                        as={React.Fragment}
                                        enter="transition ease-out duration-100"
                                        enterFrom="transform opacity-0 scale-95"
                                        enterTo="transform opacity-100 scale-100"
                                        leave="transition ease-in duration-75"
                                        leaveFrom="transform opacity-100 scale-100"
                                        leaveTo="transform opacity-0 scale-95"
                                    >
                                        <Menu.Items className="absolute left-0 mt-2 w-64 bg-white divide-y divide-gray-100 rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50 max-h-60 overflow-auto">
                                            <div className="px-1 py-1 ">
                                                {sprints.map(s => (
                                                    <Menu.Item key={s.id}>
                                                        {({ active }) => (
                                                            <button
                                                                onClick={() => setSelectedSprint(s)}
                                                                className={`${active ? 'bg-blue-500 text-white' : 'text-gray-900'
                                                                    } group flex w-full items-center justify-between rounded-md px-2 py-2 text-sm`}
                                                            >
                                                                <span>{s.name}</span>
                                                                {s.isActive && <span className="bg-green-100 text-green-800 text-xs px-1 rounded">{t('kanban:sprint.active')}</span>}
                                                            </button>
                                                        )}
                                                    </Menu.Item>
                                                ))}
                                            </div>
                                            <div className="px-1 py-1">
                                                <Menu.Item>
                                                    {({ active }) => (
                                                        <button
                                                            onClick={() => {
                                                                setInitialSprintForm(true);
                                                                setIsSprintModalOpen(true);
                                                            }}
                                                            className={`${active ? 'bg-blue-500 text-white' : 'text-blue-600'
                                                                } group flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold`}
                                                        >
                                                            <Plus size={16} />
                                                            <span>{t('kanban:sprint.new')}</span>
                                                        </button>
                                                    )}
                                                </Menu.Item>
                                            </div>
                                        </Menu.Items>
                                    </Transition>
                                </Menu>

                                {/* Close Sprint Action */}
                                {selectedSprint && (selectedSprint.status === 'active' || selectedSprint.status === 'open') && (
                                    <button
                                        onClick={() => {
                                            setSprintToClose(selectedSprint);
                                            setIsSprintModalOpen(true);
                                        }}
                                        className="ml-2 px-3 py-1 bg-red-50 text-red-600 rounded-full text-xs font-bold hover:bg-red-100 transition-colors border border-red-100"
                                    >
                                        {t('kanban:sprint.close')}
                                    </button>
                                )}
                            </div>
                        )}

                        {/* Closed Sprint Actions */}
                        {selectedSprint?.status === 'closed' && (
                            <button
                                onClick={() => setIsMoveCardsOpen(true)}
                                className="ml-4 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold hover:bg-orange-200 transition-colors"
                            >
                                {t('kanban:workspace.movePending')}
                            </button>
                        )}
                    </div>

                    {/* KPIs & Actions */}
                    <div className="flex items-center gap-4 shrink-0">
                        {metrics && (
                            <div className="hidden xl:flex items-center gap-4 mr-4">
                                <div className="flex flex-col items-center px-3 border-r">
                                    <span className="text-xs text-gray-400 font-bold uppercase">{t('kanban:workspace.metrics.totalPoints')}</span>
                                    <span className="text-lg font-bold text-gray-800 flex items-center gap-1">
                                        <Award size={14} className="text-purple-500" /> {metrics.totalPoints}
                                    </span>
                                </div>
                                <div className="flex flex-col items-center px-3 border-r">
                                    <span className="text-xs text-gray-400 font-bold uppercase">{t('kanban:workspace.metrics.avgVelocity')}</span>
                                    <span className="text-lg font-bold text-gray-800 flex items-center gap-1">
                                        <Activity size={14} className="text-blue-500" /> {metrics.averageSprintPoints}
                                    </span>
                                </div>
                                <div className="flex flex-col items-center px-3 border-r cursor-help" title={t('kanban:workspace.metrics.unscoredTitle')}>
                                    <span className="text-xs text-gray-400 font-bold uppercase">{t('kanban:workspace.metrics.notScored')}</span>
                                    <span className={`text-lg font-bold flex items-center gap-1 ${metrics.unscoredCards > 0 ? 'text-orange-500' : 'text-gray-800'}`}>
                                        <AlertCircle size={14} /> {metrics.unscoredCards}
                                    </span>
                                </div>
                                <button
                                    onClick={() => setShowBurndown(!showBurndown)}
                                    className={`px-3 py-1 rounded border text-sm flex items-center gap-2 ${showBurndown ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white hover:bg-gray-50'}`}
                                >
                                    <Calendar size={14} /> {t('kanban:workspace.metrics.burndown')}
                                </button>
                            </div>
                        )}

                        {/* Settings Button */}
                        {selectedSquad && (
                            <Menu as="div" className="relative">
                                <Menu.Button className="p-2 rounded-full border shadow-sm transition-all hover:bg-gray-50 text-gray-600">
                                    <Settings size={20} />
                                </Menu.Button>
                                <Transition
                                    as={React.Fragment}
                                    enter="transition ease-out duration-100"
                                    enterFrom="transform opacity-0 scale-95"
                                    enterTo="transform opacity-100 scale-100"
                                    leave="transition ease-in duration-75"
                                    leaveFrom="transform opacity-100 scale-100"
                                    leaveTo="transform opacity-0 scale-95"
                                >
                                    <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                                        <div className="py-1">
                                            <Menu.Item>
                                                {({ active }) => (
                                                    <button
                                                        onClick={() => setIsMembersModalOpen(true)}
                                                        className={`${active ? 'bg-gray-100' : ''} flex w-full items-center px-4 py-2 text-sm text-gray-700`}
                                                    >
                                                        <Users size={16} className="mr-3" />
                                                        {t('kanban:squad.membersCount')}
                                                    </button>
                                                )}
                                            </Menu.Item>
                                            <Menu.Item>
                                                {({ active }) => (
                                                    <button
                                                        onClick={() => setIsLaneModalOpen(true)}
                                                        className={`${active ? 'bg-gray-100' : ''} flex w-full items-center px-4 py-2 text-sm text-gray-700`}
                                                    >
                                                        <Settings size={16} className="mr-3" />
                                                        {t('kanban:lane.title')}
                                                    </button>
                                                )}
                                            </Menu.Item>
                                            <Menu.Item>
                                                {({ active }) => (
                                                    <button
                                                        onClick={() => navigate('/kanban/card-types')}
                                                        className={`${active ? 'bg-gray-100' : ''} flex w-full items-center px-4 py-2 text-sm text-gray-700`}
                                                    >
                                                        <Tag size={16} className="mr-3" />
                                                        {t('kanban:card.types')}
                                                    </button>
                                                )}
                                            </Menu.Item>
                                            <Menu.Item>
                                                {({ active }) => (
                                                    <button
                                                        onClick={() => setIsTrashModalOpen(true)}
                                                        className={`${active ? 'bg-gray-100' : ''} flex w-full items-center px-4 py-2 text-sm text-red-600`}
                                                    >
                                                        <Trash2 size={16} className="mr-3" />
                                                        {t('kanban:trash.title')}
                                                    </button>
                                                )}
                                            </Menu.Item>
                                        </div>
                                    </Menu.Items>
                                </Transition>
                            </Menu>
                        )}

                        <button
                            onClick={() => setIsFilterOpen(!isFilterOpen)}
                            className={`p-2 rounded-full border shadow-sm transition-all ${isFilterOpen ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                            title={t('kanban:filters.title')}
                        >
                            <FilterIcon size={20} />
                        </button>

                        <button
                            onClick={() => setIsChatOpen(!isChatOpen)}
                            className={`p-2 rounded-full border shadow-sm transition-all relative ${isChatOpen ? 'bg-blue-600 text-white ring-2 ring-blue-300' : 'bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <MessageSquare size={20} />
                            {hasUnread && !isChatOpen && (
                                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-white"></span>
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Filters Bar */}
                <KanbanFiltersBar
                    isOpen={isFilterOpen}
                    onClose={() => setIsFilterOpen(false)}
                    filters={filters}
                    onFilterChange={setFilters}
                    members={members}
                    squadId={selectedSquad?.id || ''}
                />

                {/* Content Area */}
                <div className="flex-1 overflow-hidden relative flex flex-col">
                    {/* Burndown Collapse */}
                    <Transition
                        show={showBurndown}
                        enter="transition ease-out duration-200"
                        enterFrom="transform -translate-y-full opacity-0"
                        enterTo="transform translate-y-0 opacity-100"
                        leave="transition ease-in duration-150"
                        leaveFrom="transform translate-y-0 opacity-100"
                        leaveTo="transform -translate-y-full opacity-0"
                    >
                        <div className="bg-white border-b p-4 shadow-inner shrink-0">
                            <div className="max-w-5xl mx-auto">
                                <h4 className="font-bold text-gray-700 mb-2">{t('kanban:workspace.metrics.burndownTitle')}</h4>
                                <BurndownChart data={metrics?.burndown || []} height={180} />
                            </div>
                        </div>
                    </Transition>

                    {/* Kanban Board */}
                    <div className="flex-1 min-h-0 w-full">
                        {selectedSprint ? (
                            <KanbanBoard
                                sprintId={selectedSprint.id}
                                className="h-full"
                                hideHeader={true}
                                refreshKey={kanbanRefreshKey}
                                filters={filters}
                            />
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400">
                                {t('kanban:error.selectSprint')}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Chat Sidebar */}
            <SquadChat
                squadId={selectedSquad?.id || ''}
                sprintId={selectedSprint?.id}
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
                isPinned={isChatPinned}
                onPinToggle={() => setIsChatPinned(!isChatPinned)}
                lastReadAt={lastReadAt}
                onMarkRead={handleMarkRead}
            />

            {/* Move Cards Modal */}
            {isMoveCardsOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-lg p-6 w-96 shadow-2xl">
                        <h3 className="text-lg font-bold mb-4">{t('kanban:workspace.movePending')}</h3>
                        <p className="text-sm text-gray-600 mb-4">{t('kanban:sprint.migrateCards')}</p>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Target Sprint</label>
                                <select
                                    className="w-full border rounded p-2"
                                    value={targetSprintId}
                                    onChange={(e) => setTargetSprintId(e.target.value)}
                                >
                                    <option value="">Select Sprint...</option>
                                    {sprints.filter(s => s.isActive || s.status === 'open').map(s => (
                                        <option key={s.id} value={s.id}>{s.name} {s.isActive ? '(Active)' : ''}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    onClick={() => setIsMoveCardsOpen(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                                    disabled={movingCards}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleMoveCards}
                                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                                    disabled={!targetSprintId || movingCards}
                                >
                                    {movingCards ? 'Moving...' : 'Move Cards'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sprint Management Modal */}
            {selectedSquad && (
                <SprintListModal
                    isOpen={isSprintModalOpen}
                    onClose={() => {
                        setIsSprintModalOpen(false);
                        setInitialSprintForm(false);
                        setSprintToClose(null);
                        const refreshSprints = async () => {
                            if (!selectedSquad) return;
                            try {
                                const data = await kanbanApi.getSprintsBySquadId(selectedSquad.id);
                                setSprints(data);
                                if (selectedSprint) {
                                    const updated = data.find(s => s.id === selectedSprint.id);
                                    if (updated) setSelectedSprint(updated);
                                }
                            } catch (err) { console.error(err); }
                        };
                        refreshSprints();
                    }}
                    squadId={selectedSquad.id}
                    squadName={selectedSquad.name}
                    initialShowForm={initialSprintForm}
                    sprintToClose={sprintToClose}
                    currentSprintId={selectedSprint?.id}
                />
            )}

            {isLaneModalOpen && selectedSprint && (
                <LaneListModal
                    isOpen={isLaneModalOpen}
                    onClose={() => {
                        setIsLaneModalOpen(false);
                        setKanbanRefreshKey(prev => prev + 1);
                    }}
                    sprintId={selectedSprint.id}
                    sprintName={selectedSprint.name}
                />
            )}

            {isMembersModalOpen && selectedSquad && (
                <SquadMembersModal
                    isOpen={isMembersModalOpen}
                    onClose={() => setIsMembersModalOpen(false)}
                    squadId={selectedSquad.id}
                    squadName={selectedSquad.name}
                />
            )}

            {selectedSquad && (
                <KanbanTrashModal
                    isOpen={isTrashModalOpen}
                    onClose={() => setIsTrashModalOpen(false)}
                    squadId={selectedSquad.id}
                    squadName={selectedSquad.name}
                    onRestore={() => setKanbanRefreshKey(prev => prev + 1)}
                />
            )}
        </div>
    );
};
