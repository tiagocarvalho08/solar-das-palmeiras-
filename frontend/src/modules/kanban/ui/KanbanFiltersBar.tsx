import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input, Select, AsyncSelect, MultiSelect } from '../../../core/ui';
import { X, Filter as FilterIcon } from 'lucide-react';
import { kanbanApi } from '../api/kanbanApi';
import type { SquadMember, Card } from '../api/kanbanApi';

export interface KanbanFilters {
    text?: string;
    assigneeId?: string;
    status?: string[];
    parentId?: string;
    pointsMin?: number;
    pointsMax?: number;
}

interface KanbanFiltersBarProps {
    isOpen: boolean;
    onClose: () => void;
    filters: KanbanFilters;
    onFilterChange: (filters: KanbanFilters) => void;
    members: SquadMember[];
    squadId: string;
}

export const KanbanFiltersBar: React.FC<KanbanFiltersBarProps> = ({
    isOpen,
    onClose,
    filters,
    onFilterChange,
    members,
    squadId,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const [localFilters, setLocalFilters] = useState<KanbanFilters>(filters);
    const [allCards, setAllCards] = useState<Card[]>([]);

    // Sync external changes
    useEffect(() => {
        setLocalFilters({
            ...filters,
            status: filters.status || []
        });
    }, [filters]);

    // Load cards for Parent Filter
    useEffect(() => {
        if (isOpen && squadId) {
            const fetchCards = async () => {
                try {
                    const cards = await kanbanApi.getCardsBySquad(squadId);
                    setAllCards(cards);
                } catch (error) {
                    console.error('Failed to load cards for filter', error);
                }
            };
            // Only fetch if empty or likely stale? For now fetch on open to be fresh
            fetchCards();
        }
    }, [isOpen, squadId]);

    // Apply changes immediately for Selects, debounce for Inputs
    const handleChange = (key: keyof KanbanFilters, value: any) => {
        const newFilters = { ...localFilters, [key]: value };
        setLocalFilters(newFilters);

        // Se for select, aplica logo. Se for texto, o efeito debounce pega.
        // Nota: O Select do DS dispara onChange com evento nativo
        if (key === 'assigneeId' || key === 'status' || key === 'parentId') {
            onFilterChange(newFilters);
        }
    };

    // Debounce for Text and Points
    useEffect(() => {
        const timer = setTimeout(() => {
            if (
                localFilters.text !== filters.text ||
                localFilters.pointsMin !== filters.pointsMin ||
                localFilters.pointsMax !== filters.pointsMax
            ) {
                onFilterChange(localFilters);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [localFilters.text, localFilters.pointsMin, localFilters.pointsMax]);

    if (!isOpen) return null;

    const handleClear = () => {
        const empty: KanbanFilters = {};
        setLocalFilters(empty);
        onFilterChange(empty);
    };

    const assigneeOptions = [
        { value: 'unassigned', label: t('kanban:common.unassigned') },
        ...members.map(m => ({
            value: m.userId,
            label: m.user?.preferredName || m.user?.fullName || m.userId
        }))
    ];

    const statusOptions = [
        { value: 'TODO', label: t('kanban:status.TODO') },
        { value: 'DOING', label: t('kanban:status.DOING') },
        { value: 'DONE', label: t('kanban:status.DONE') },
        { value: 'CANCELED', label: t('kanban:status.CANCELED') },
        { value: 'BACKLOG', label: t('kanban:status.BACKLOG') },
    ];

    return (
        <div className="bg-white border-b p-4 shadow-sm animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <FilterIcon size={16} /> {t('kanban:filters.title')}
                </h3>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleClear}
                        className="text-xs text-gray-500 hover:text-red-500 underline"
                    >
                        {t('kanban:filters.clear')}
                    </button>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={18} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {/* Text Filter */}
                <div className="col-span-1 md:col-span-2 lg:col-span-1">
                    <Input
                        label={t('kanban:filters.text')}
                        value={localFilters.text || ''}
                        onChange={(e) => handleChange('text', e.target.value)}
                        placeholder="Search..."
                        className="w-full"
                    />
                </div>

                {/* Assignee Filter */}
                <div>
                    <Select
                        label={t('kanban:filters.assignee')}
                        value={localFilters.assigneeId || ''}
                        onChange={(e) => handleChange('assigneeId', e.target.value)}
                        options={assigneeOptions}
                        placeholder={t('common:all')}
                    />
                </div>

                {/* Status Filter */}
                <div>
                    <MultiSelect
                        label={t('kanban:filters.status')}
                        value={localFilters.status || []}
                        onChange={(value) => handleChange('status', value)}
                        options={statusOptions}
                        placeholder={t('common:all')}
                    />
                </div>

                {/* Points Min */}
                <div>
                    <Input
                        type="number"
                        label={t('kanban:filters.pointsMin')}
                        value={localFilters.pointsMin || ''}
                        onChange={(e) => handleChange('pointsMin', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="0"
                    />
                </div>

                {/* Points Max */}
                <div>
                    <Input
                        type="number"
                        label={t('kanban:filters.pointsMax')}
                        value={localFilters.pointsMax || ''}
                        onChange={(e) => handleChange('pointsMax', e.target.value ? Number(e.target.value) : undefined)}
                        placeholder="100"
                    />
                </div>

                {/* Parent Filter */}
                <div>
                    <AsyncSelect<Card>
                        label={t('kanban:filters.parent')}
                        value={allCards.find(c => c.id === localFilters.parentId) || null}
                        onChange={(selected) => handleChange('parentId', selected?.id || '')}
                        loadOptions={async (query) => {
                            return (allCards || []).filter(c =>
                            (c.title.toLowerCase().includes(query.toLowerCase()) ||
                                String(c.order).includes(query))
                            );
                        }}
                        getOptionLabel={(c) => `#${c.order} ${c.title}`}
                        getOptionValue={(c) => c.id}
                        placeholder={allCards.length ? t('common:all') : t('common:loading')}
                        key={`parent-filter-${allCards.length}`}
                        className="w-full"
                    />
                </div>

            </div>
        </div>
    );
};
