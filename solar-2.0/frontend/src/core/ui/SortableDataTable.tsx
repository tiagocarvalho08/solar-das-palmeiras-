import { 
    DndContext, 
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { ColumnDef } from './DataTable';

interface SortableDataTableProps<T> {
    data: T[];
    columns: ColumnDef<T>[];
    keyExtractor: (item: T) => string;
    onReorder: (newData: T[]) => void;
    loading?: boolean;
}

const SortableRow = <T,>({ 
    item, 
    columns, 
    id, 
    index 
}: { 
    item: T; 
    columns: ColumnDef<T>[]; 
    id: string;
    index: number;
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        backgroundColor: 'var(--secondary-color)',
        zIndex: isDragging ? 1 : 0,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <tr ref={setNodeRef} style={style} className="transition-colors border-b last:border-0" {...attributes}>
            <td className="px-3 py-4 text-center cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-500" {...listeners}>
                <GripVertical size={18} />
            </td>
            {columns.map((col, colIdx) => (
                <td 
                    key={colIdx} 
                    className={`px-6 py-4 text-sm ${col.className || ''}`}
                    style={{ 
                        borderColor: 'var(--tertiary-color)', 
                        color: 'var(--text-main)' 
                    }}
                >
                    {col.cell ? col.cell(item, index) : (col.accessorKey ? String(item[col.accessorKey]) : null)}
                </td>
            ))}
        </tr>
    );
};

export function SortableDataTable<T extends { id?: string | number }>({ 
    data, 
    columns, 
    keyExtractor, 
    onReorder,
    loading 
}: SortableDataTableProps<T>) {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (over && active.id !== over.id) {
            const oldIndex = data.findIndex((item) => keyExtractor(item) === active.id);
            const newIndex = data.findIndex((item) => keyExtractor(item) === over.id);
            onReorder(arrayMove(data, oldIndex, newIndex));
        }
    };

    return (
        <div className="shadow-md rounded-lg w-full overflow-hidden border transition-all duration-300"
             style={{ backgroundColor: 'var(--secondary-color)', borderColor: 'var(--tertiary-color)' }}>
            <table className="min-w-full">
                <thead style={{ backgroundColor: 'var(--primary-color)' }}>
                    <tr>
                        <th className="w-10 px-3 py-3 border-b" style={{ borderColor: 'var(--tertiary-color)' }}></th>
                        {columns.map((col, idx) => (
                            <th 
                                key={idx} 
                                className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider border-b ${col.className || ''}`}
                                style={{ 
                                    borderColor: 'var(--tertiary-color)', 
                                    color: 'var(--section-text-color)' 
                                }}
                            >
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {loading ? (
                        <tr>
                            <td colSpan={columns.length + 1} className="text-center p-8 text-slate-500 italic">Carregando...</td>
                        </tr>
                    ) : (
                        <DndContext 
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext 
                                items={data.map(item => keyExtractor(item))}
                                strategy={verticalListSortingStrategy}
                            >
                                {data.map((item, index) => (
                                    <SortableRow 
                                        key={keyExtractor(item)} 
                                        id={keyExtractor(item)} 
                                        item={item} 
                                        columns={columns} 
                                        index={index}
                                    />
                                ))}
                            </SortableContext>
                        </DndContext>
                    )}
                </tbody>
            </table>
        </div>
    );
}
