import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Button, Input, useToast } from '../../../core/ui';
import { menuApi } from '../api/menuApi';
import type { MenuItemDto } from '../api/menuApi';
import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { DragDropContext, Draggable } from '@hello-pangea/dnd';
import { StrictModeDroppable } from '../../../core/ui/StrictModeDroppable';
import { IconSelector } from '../../../core/ui/IconSelector';
import { extractErrorMessage } from '../../../core/utils/error';

interface MenuGroupMenuModalProps {
    isOpen: boolean;
    onClose: () => void;
    groupId: string;
    groupName: string;
}

export const MenuGroupMenuModal: React.FC<MenuGroupMenuModalProps> = ({
    isOpen,
    onClose,
    groupId,
    groupName,
}) => {
    const { t } = useTranslation(['permissions', 'common']);
    const { success, error: showError } = useToast();
    
    const [menuItems, setMenuItems] = useState<MenuItemDto[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const loadMenu = async () => {
            setLoading(true);
            try {
                const data = await menuApi.getGroupMenu(groupId);
                const itemsWithIds = data.map((item, idx) => ({
                    ...item,
                    id: item.id || `item_${idx}_${Math.random().toString(36).substr(2, 9)}`
                }));
                // Ordenar por order garantindo integridade visual inicial
                setMenuItems(itemsWithIds.sort((a, b) => (a.order || 0) - (b.order || 0)));
            } catch (error) {
                showError(extractErrorMessage(error, t));
            } finally {
                setLoading(false);
            }
        };

        if (isOpen && groupId) {
            loadMenu();
        }
    }, [isOpen, groupId]);

    const handleAddRow = () => {
        const nextOrder = menuItems.length + 1;
        setMenuItems([
            ...menuItems,
            {
                id: `new_${Math.random().toString(36).substr(2, 9)}`,
                label: 'Novo Item',
                path: '/rota',
                icon: 'Circle',
                order: nextOrder
            }
        ]);
    };

    const handleRemoveRow = (index: number) => {
        setMenuItems(menuItems.filter((_, idx) => idx !== index));
    };

    const handleUpdateRow = (index: number, field: keyof MenuItemDto, value: any) => {
        const updated = [...menuItems];
        updated[index] = {
            ...updated[index],
            [field]: value
        };
        setMenuItems(updated);
    };

    const handleDragEnd = (result: any) => {
        const { destination, source } = result;

        // Solto fora da lista
        if (!destination) return;

        // Sem alteração na posição
        if (destination.index === source.index) return;

        // Reordenar a lista localmente
        const reordered = Array.from(menuItems);
        const [movedItem] = reordered.splice(source.index, 1);
        reordered.splice(destination.index, 0, movedItem);

        // Atualizar propriedade de order sequencialmente por índice
        const updatedWithOrder = reordered.map((item, idx) => ({
            ...item,
            order: idx + 1
        }));

        setMenuItems(updatedWithOrder);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            // Garantir re-mapeamento final da ordem sequencial
            const itemsToSave = menuItems.map((item, idx) => ({
                label: item.label,
                path: item.path,
                icon: item.icon,
                order: idx + 1
            }));

            await menuApi.saveGroupMenu(groupId, itemsToSave);
            success(t('groups.saveSuccess', 'Menu salvo com sucesso!'));
            onClose();
        } catch (error) {
            showError(extractErrorMessage(error, t));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={`Configurar Menu - ${groupName}`}
            size="lg"
            disableAnimation={true}
            footer={
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={onClose} disabled={saving}>
                        {t('common:cancel')}
                    </Button>
                    <Button onClick={handleSave} loading={saving}>
                        {t('common:save')}
                    </Button>
                </div>
            }
        >
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-500">
                        Arraste as linhas para cima e para baixo para alterar a ordem visual dos links.
                    </span>
                    <Button
                        variant="primary"
                        onClick={handleAddRow}
                        disabled={loading}
                    >
                        <Plus size={16} className="mr-2" />
                        Adicionar Item
                    </Button>
                </div>

                {loading ? (
                    <div className="text-center py-8">{t('common:loading')}</div>
                ) : menuItems.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-gray-200 rounded-lg text-gray-400">
                        Nenhum item de menu configurado para este grupo de acesso.
                    </div>
                ) : (
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th scope="col" className="w-10 px-4 py-3"></th>
                                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Rótulo</th>
                                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Caminho</th>
                                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-56">Ícone</th>
                                    <th scope="col" className="relative px-4 py-3 w-16">
                                        <span className="sr-only">Ações</span>
                                    </th>
                                </tr>
                            </thead>
                            <DragDropContext onDragEnd={handleDragEnd}>
                                <StrictModeDroppable droppableId="group-menu-droppable">
                                    {(provided) => (
                                        <tbody
                                            {...provided.droppableProps}
                                            ref={provided.innerRef}
                                            className="bg-white divide-y divide-gray-200"
                                        >
                                            {menuItems.map((item, index) => (
                                                <Draggable
                                                    key={item.id}
                                                    draggableId={item.id || `item-${index}`}
                                                    index={index}
                                                >
                                                    {(provided, snapshot) => (
                                                        <tr
                                                            ref={provided.innerRef}
                                                            {...provided.draggableProps}
                                                            className={`transition-colors ${snapshot.isDragging ? 'bg-blue-50/50' : 'hover:bg-gray-50/50'}`}
                                                            style={provided.draggableProps.style}
                                                        >
                                                            <td className="px-4 py-3 whitespace-nowrap align-middle">
                                                                <div
                                                                    {...provided.dragHandleProps}
                                                                    className="cursor-grab active:cursor-grabbing p-1 rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 inline-block"
                                                                >
                                                                    <GripVertical size={16} />
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap align-middle">
                                                                <Input
                                                                    value={item.label}
                                                                    onChange={(e) => handleUpdateRow(index, 'label', e.target.value)}
                                                                    className="w-full"
                                                                />
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap align-middle">
                                                                <Input
                                                                    value={item.path}
                                                                    onChange={(e) => handleUpdateRow(index, 'path', e.target.value)}
                                                                    className="w-full"
                                                                />
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap align-middle">
                                                                <IconSelector
                                                                    value={item.icon}
                                                                    onChange={(icon) => handleUpdateRow(index, 'icon', icon)}
                                                                />
                                                            </td>
                                                            <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium align-middle">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveRow(index)}
                                                                    className="text-red-600 hover:text-red-900 transition-colors p-1.5 rounded hover:bg-red-50"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </tbody>
                                    )}
                                </StrictModeDroppable>
                            </DragDropContext>
                        </table>
                    </div>
                )}
            </div>
        </Modal>
    );
};
