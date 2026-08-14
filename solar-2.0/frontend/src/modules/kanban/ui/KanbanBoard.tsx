import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, useToast } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Lane, Sprint, Card } from '../api/kanbanApi';
import { ArrowLeft, Plus, Settings, Users } from 'lucide-react';
import { LaneListModal } from './LaneListModal';
import { CardItem } from './CardItem';
import { CardModal } from './CardModal';
import { CardFormModal } from './CardFormModal';
import { SquadMembersModal } from './SquadMembersModal';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { KanbanFilters } from './KanbanFiltersBar';

interface KanbanBoardProps {
    sprintId?: string;
    className?: string; // Allow custom styling
    hideHeader?: boolean;
    refreshKey?: number;
    filters?: KanbanFilters;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = (propProps) => {
    const { sprintId: propSprintId, className, hideHeader, filters } = propProps;
    const params = useParams<{ sprintId: string }>();
    const sprintId = propSprintId || params.sprintId;
    const { t } = useTranslation(['kanban', 'common']);
    const navigate = useNavigate();
    const { error } = useToast();

    const [sprint, setSprint] = useState<Sprint | null>(null);
    const [lanes, setLanes] = useState<Lane[]>([]);
    const [cardsPerLane, setCardsPerLane] = useState<Record<string, Card[]>>({});

    // Modais
    const [isLaneModalOpen, setIsLaneModalOpen] = useState(false);
    const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
    const [createCardLane, setCreateCardLane] = useState<{ id: string, name: string } | null>(null);
    const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);

    const [loading, setLoading] = useState(true);
    const scrollContainerRef = useRef<HTMLDivElement>(null);

    // Helper to check if any filter is active
    const isFiltered = filters && Object.values(filters).some((v) => {
        if (Array.isArray(v)) return v.length > 0;
        return v !== undefined && v !== '';
    });

    useEffect(() => {
        // If loading, the element is not rendered yet
        if (loading) return;

        const container = scrollContainerRef.current;
        if (!container) return;

        const onWheel = (e: WheelEvent) => {
            if (e.deltaY !== 0) {
                // Check if the mouse is over a card element
                const target = e.target as HTMLElement;
                const isOverCard = target.closest('[data-card-item]') !== null;

                if (isOverCard) {
                    // Mouse is over a card: let the lane scroll vertically (native behavior)
                    // Find the lane container and ensure it scrolls
                    const laneContainer = target.closest('[data-lane-droppable]') as HTMLElement;
                    if (laneContainer) {
                        // Let the native scroll happen on the lane
                        // Don't prevent default - allow vertical scroll on the lane
                        return;
                    }
                }

                // Mouse is NOT over a card: scroll the board horizontally
                container.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        };

        container.addEventListener('wheel', onWheel, { passive: false });
        return () => container.removeEventListener('wheel', onWheel);
    }, [loading]);

    // Handle external refresh trigger
    const { refreshKey } = propProps;
    useEffect(() => {
        if (refreshKey !== undefined && !loading) {
            fetchBoardData(true);
        }
    }, [refreshKey]);

    const fetchBoardData = useCallback(async (silent = false) => {
        if (!sprintId) return;
        if (!silent) setLoading(true);
        try {
            const [sprintData, lanesData] = await Promise.all([
                kanbanApi.getSprintById(sprintId),
                kanbanApi.getLanesBySprintId(sprintId),
            ]);

            setSprint(sprintData);
            const sortedLanes = lanesData.sort((a, b) => a.order - b.order);
            setLanes(sortedLanes);

            // Buscar cards de todas as raias
            const cardsPromises = sortedLanes.map(lane => kanbanApi.getCardsByLane(lane.id));
            const cardsResults = await Promise.all(cardsPromises);

            const newCardsPerLane: Record<string, Card[]> = {};
            sortedLanes.forEach((lane, index) => {
                newCardsPerLane[lane.id] = cardsResults[index].filter(c => c.status !== 'CANCELED');
            });

            setCardsPerLane(newCardsPerLane);
        } catch (err) {
            error(t('kanban:error.fetchBoard'));
        } finally {
            if (!silent) setLoading(false);
        }
    }, [sprintId, t, error]);

    useEffect(() => {
        fetchBoardData();
    }, [fetchBoardData]);

    const onDragEnd = async (result: any) => {
        // Disable drag if filtered
        if (isFiltered) return;

        const { destination, source, draggableId } = result;

        if (!destination) return;

        if (
            destination.droppableId === source.droppableId &&
            destination.index === source.index
        ) {
            return;
        }

        const sourceLaneId = source.droppableId;
        const destLaneId = destination.droppableId;

        const sourceCards = [...cardsPerLane[sourceLaneId]];
        const destCards = sourceLaneId === destLaneId ? sourceCards : [...cardsPerLane[destLaneId]];

        const [movedCard] = sourceCards.splice(source.index, 1);
        destCards.splice(destination.index, 0, movedCard);

        // Atualizar estado local imediatamente para feedback visual
        const newCardsPerLane = { ...cardsPerLane };
        newCardsPerLane[sourceLaneId] = sourceCards;
        if (sourceLaneId !== destLaneId) {
            newCardsPerLane[destLaneId] = destCards;
        }
        setCardsPerLane(newCardsPerLane);

        // Persistir no backend
        try {
            await kanbanApi.updateCard(draggableId, {
                laneId: destLaneId,
                order: destination.index,
            });
            // Re-fetch para garantir ordem correta se houver lógica complexa no backend
            // fetchBoardData(); 
        } catch (err) {
            error(t('common:error'));
            fetchBoardData(); // Reverter se der erro
        }
    };

    const getFilteredCards = (laneId: string) => {
        const cards = cardsPerLane[laneId] || [];
        if (!isFiltered || !filters) return cards;

        return cards.filter(card => {
            if (filters.text) {
                const lower = filters.text.toLowerCase();
                const matchName = card.title.toLowerCase().includes(lower);
                const matchDesc = card.description?.toLowerCase().includes(lower);
                if (!matchName && !matchDesc) return false;
            }
            if (filters.assigneeId) {
                if (filters.assigneeId === 'unassigned') {
                    if (card.assigneeId) return false;
                } else if (card.assigneeId !== filters.assigneeId) {
                    return false;
                }
            }
            if (filters.status && filters.status.length > 0) {
                if (!filters.status.includes(card.status)) return false;
            }

            if (filters.pointsMin !== undefined && card.points <= filters.pointsMin) return false;
            if (filters.pointsMax !== undefined && card.points >= filters.pointsMax) return false;

            if (filters.parentId && card.parentId !== filters.parentId) return false;

            return true;
        });
    };


    if (loading) return <div className="p-8 text-center">{t('common:loading')}</div>;
    if (!sprint) return <div className="p-8 text-center">{t('kanban:error.sprintNotFound')}</div>;

    return (
        <div className={`flex flex-col h-full overflow-hidden ${className || ''}`} style={{ backgroundColor: 'var(--background-color)' }}>
            {/* Header */}
            {!hideHeader && (
                <div className="bg-white border-b px-6 py-4 flex items-center justify-between shadow-sm flex-shrink-0">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/kanban/squads')}
                            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            title={t('common:back')}
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-bold text-gray-900">{sprint.name}</h1>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${sprint.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                                    }`}>
                                    {t(`kanban:sprint.${sprint.status}`)}
                                </span>
                            </div>
                            <p className="text-sm text-gray-500">{sprint.goal}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button variant="secondary" size="sm" onClick={() => setIsMembersModalOpen(true)}>
                            <Users size={18} className="mr-2" />
                            {t('kanban:squad.membersCount')}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setIsLaneModalOpen(true)}>
                            <Settings size={18} className="mr-2" />
                            {t('kanban:lane.title')}
                        </Button>
                    </div>
                </div>
            )}

            {/* Board Area */}
            <DragDropContext onDragEnd={onDragEnd}>
                <div
                    ref={scrollContainerRef}
                    className="flex-1 overflow-x-auto p-6 scrollbar-thin scrollbar-thumb-gray-300"
                >
                    <div className="flex gap-6 h-full min-w-max pb-4">
                        {lanes.map((lane) => {
                            const filteredCards = getFilteredCards(lane.id);

                            // Check if filtering removed cards to show different "empty" state if needed
                            // For now, standard empty state works.

                            return (
                                <div key={lane.id} className="w-80 flex flex-col bg-gray-100/70 rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                                    {/* Lane Header */}
                                    <div className="p-3 border-b flex items-center justify-between bg-white/80 backdrop-blur-sm">
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <h3 className="font-semibold text-gray-700 truncate">{lane.name}</h3>
                                            <span className="bg-gray-200 text-gray-600 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                                                {filteredCards.length}
                                            </span>
                                            {lane.isBacklog && (
                                                <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                                                    {t('kanban:lane.backlog')}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => setCreateCardLane({ id: lane.id, name: lane.name })}
                                            className="p-1 hover:bg-gray-100 rounded transition-colors text-gray-400 hover:text-blue-600"
                                            title={t('kanban:card.new')}
                                        >
                                            <Plus size={18} />
                                        </button>
                                    </div>

                                    {/* Droppable Area */}
                                    <Droppable droppableId={lane.id} isDropDisabled={!!isFiltered}>
                                        {(provided, snapshot) => (
                                            <div
                                                {...provided.droppableProps}
                                                ref={provided.innerRef}
                                                data-lane-droppable="true"
                                                className={`flex-1 overflow-y-auto p-3 space-y-3 transition-colors ${snapshot.isDraggingOver ? 'bg-blue-50/30' : ''
                                                    }`}
                                            >
                                                {filteredCards.map((card, index) => (
                                                    <Draggable
                                                        key={card.id}
                                                        draggableId={card.id}
                                                        index={index}
                                                        isDragDisabled={!!isFiltered}
                                                    >
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                {...provided.dragHandleProps}
                                                                data-card-item="true"
                                                                style={{
                                                                    ...provided.draggableProps.style,
                                                                    opacity: snapshot.isDragging ? 0.9 : 1,
                                                                }}
                                                            >
                                                                <CardItem
                                                                    card={card}
                                                                    onClick={() => setSelectedCardId(card.id)}
                                                                />
                                                            </div>
                                                        )}
                                                    </Draggable>
                                                ))}
                                                {provided.placeholder}

                                                {filteredCards.length === 0 && !snapshot.isDraggingOver && (
                                                    <div className="text-xs text-gray-400 text-center py-8 italic opacity-60">
                                                        {t('kanban:card.noCards')}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            );
                        })}

                        {/* Add Lane Placeholder */}
                        <button
                            onClick={() => setIsLaneModalOpen(true)}
                            className="w-80 h-14 flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 hover:border-blue-300 hover:text-blue-500 hover:bg-white transition-all group flex-shrink-0 self-start mt-0"
                        >
                            <Plus size={20} className="group-hover:scale-110 transition-transform" />
                            <span className="font-semibold text-sm">{t('kanban:lane.new')}</span>
                        </button>
                    </div>
                </div>
            </DragDropContext>

            {/* Modals */}
            {/* These modals are triggered by board interactions, so they should always be available */}
            {selectedCardId && (
                <CardModal
                    cardId={selectedCardId}
                    isOpen={!!selectedCardId}
                    onClose={() => {
                        setSelectedCardId(null);
                        fetchBoardData(true);
                    }}
                    onUpdate={() => fetchBoardData(true)} // Silent update to prevent flickering
                />
            )}

            {createCardLane && (
                <CardFormModal
                    isOpen={!!createCardLane}
                    laneId={createCardLane.id}
                    laneName={createCardLane.name}
                    onClose={() => setCreateCardLane(null)}
                    onSuccess={() => fetchBoardData(true)} // Silent update for new cards
                    squadId={sprint?.squadId || ''}
                />
            )}

            {/* These modals are managed internally only if header is shown */}
            {!hideHeader && (
                <>
                    {isLaneModalOpen && (
                        <LaneListModal
                            isOpen={isLaneModalOpen}
                            onClose={() => {
                                setIsLaneModalOpen(false);
                                fetchBoardData(true); // Silent update for lane changes too
                            }}
                            sprintId={sprintId || ''}
                            sprintName={sprint.name}
                        />
                    )}

                    {isMembersModalOpen && sprint && (
                        <SquadMembersModal
                            isOpen={isMembersModalOpen}
                            onClose={() => setIsMembersModalOpen(false)}
                            squadId={sprint.squadId}
                            squadName={sprint.name}
                        />
                    )}
                </>
            )}
        </div>
    );
};
