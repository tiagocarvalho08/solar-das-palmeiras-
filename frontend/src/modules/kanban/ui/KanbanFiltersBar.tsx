import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Input, Select } from '../../../core/ui';
import { X, Filter as FilterIcon } from 'lucide-react';
import type { SquadMember } from '../api/kanbanApi';

export interface KanbanFilters {
    text?: string;
    assigneeId?: string;
    status?: string;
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
}

export const KanbanFiltersBar: React.FC<KanbanFiltersBarProps> = ({
    isOpen,
    onClose,
    filters,
    onFilterChange,
    members,
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const [localFilters, setLocalFilters] = useState<KanbanFilters>(filters);

    // Sync external changes
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    // Apply changes immediately for Selects, debounce for Inputs
    const handleChange = (key: keyof KanbanFilters, value: any) => {
        const newFilters = { ...localFilters, [key]: value };
        setLocalFilters(newFilters);

        // Se for select, aplica logo. Se for texto, o efeito debounce pega.
        // Nota: O Select do DS dispara onChange com evento nativo
        if (key === 'assigneeId' || key === 'status') {
            onFilterChange(newFilters);
        }
    };

    // Debounce for Text and Points
    useEffect(() => {
        const timer = setTimeout(() => {
            if (
                localFilters.text !== filters.text ||
                localFilters.pointsMin !== filters.pointsMin ||
                localFilters.pointsMax !== filters.pointsMax ||
                localFilters.parentId !== filters.parentId
            ) {
                onFilterChange(localFilters);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [localFilters.text, localFilters.pointsMin, localFilters.pointsMax, localFilters.parentId]);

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
        { value: '', label: t('common:all') },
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
                    <Select
                        label={t('kanban:filters.status')}
                        value={localFilters.status || ''}
                        onChange={(e) => handleChange('status', e.target.value)}
                        options={statusOptions}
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

                {/* Parent Filter (Simple Input for now as loading all cards is heavy) */}
                {/* Or maybe a text input for Parent ID/Title search? */}
                {/* User asked for Parent Filter. Usually requires a dropdown. */}
                {/* I'll use a text input for now as implementing a async select for cards is out of scope/too complex without a proper endpoint */}
                <div>
                    <Input
                        label={t('kanban:filters.parent')}
                        value={localFilters.parentId || ''}
                        onChange={(e) => handleChange('parentId', e.target.value)}
                        placeholder="ID..."
                    />
                </div>

            </div>
        </div>
    );
};
