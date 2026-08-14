import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Input, Modal, useToast } from '../../../core/ui'; // Check imports
import { kanbanApi } from '../api/kanbanApi';
import type { CardType, CreateCardTypeDto } from '../api/kanbanApi';
import { Plus, Trash, Edit, ArrowLeft, Tag } from 'lucide-react';

export const CardTypeManager: React.FC = () => {
    const { t } = useTranslation(['kanban', 'common']);
    const navigate = useNavigate();
    const { error, success } = useToast();
    const [squads, setSquads] = useState<any[]>([]); // Should Type this properly
    const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);
    const [cardTypes, setCardTypes] = useState<CardType[]>([]);
    const [loading, setLoading] = useState(false);

    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingType, setEditingType] = useState<CardType | null>(null);
    const [formData, setFormData] = useState<CreateCardTypeDto>({ name: '', color: '#3B82F6', squadId: '' });

    useEffect(() => {
        loadSquads();
    }, []);

    useEffect(() => {
        if (selectedSquadId) {
            loadCardTypes(selectedSquadId);
            setFormData(prev => ({ ...prev, squadId: selectedSquadId }));
        } else {
            setCardTypes([]);
        }
    }, [selectedSquadId]);

    const loadSquads = async () => {
        try {
            const data = await kanbanApi.getAllSquads({ limit: 100 });
            setSquads(data.data);
            if (data.data.length > 0) {
                setSelectedSquadId(data.data[0].id);
            }
        } catch (err) {
            error(t('common:error'));
        }
    };

    const loadCardTypes = async (squadId: string) => {
        setLoading(true);
        try {
            const data = await kanbanApi.getCardTypesBySquad(squadId);
            setCardTypes(data);
        } catch (err) {
            error(t('common:error'));
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingType) {
                await kanbanApi.updateCardType(editingType.id, { name: formData.name, color: formData.color });
                success(t('common:success.updated'));
            } else {
                await kanbanApi.createCardType(formData);
                success(t('common:success.created'));
            }
            setIsModalOpen(false);
            if (selectedSquadId) loadCardTypes(selectedSquadId);
        } catch (err) {
            error(t('common:error'));
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm(t('common:confirmDelete'))) return;
        try {
            await kanbanApi.deleteCardType(id);
            success(t('common:success.deleted'));
            if (selectedSquadId) loadCardTypes(selectedSquadId);
        } catch (err) {
            error(t('common:error'));
        }
    };

    const openModal = (type?: CardType) => {
        if (type) {
            setEditingType(type);
            setFormData({ name: type.name, color: type.color, squadId: type.squadId });
        } else {
            setEditingType(null);
            setFormData({ name: '', color: '#3B82F6', squadId: selectedSquadId || '' });
        }
        setIsModalOpen(true);
    };

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <Tag className="w-6 h-6" />
                        Card Types
                    </h1>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6 mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Squad</label>
                <select
                    className="w-full p-2 border rounded-md"
                    value={selectedSquadId || ''}
                    onChange={(e) => setSelectedSquadId(e.target.value)}
                >
                    {squads.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                    <h2 className="font-semibold text-gray-700">Managed Types ({cardTypes.length})</h2>
                    <Button onClick={() => openModal()} disabled={!selectedSquadId}>
                        <Plus size={16} className="mr-2" />
                        Add Type
                    </Button>
                </div>

                <div className="divide-y">
                    {loading ? (
                        <div className="p-8 text-center text-gray-500">Loading...</div>
                    ) : cardTypes.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">No card types found.</div>
                    ) : (
                        cardTypes.map(type => (
                            <div key={type.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                                <div className="flex items-center gap-3">
                                    <div
                                        className="w-6 h-6 rounded flex-shrink-0"
                                        style={{ backgroundColor: type.color }}
                                    ></div>
                                    <span className="font-medium text-gray-800">{type.name}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => openModal(type)}
                                        className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                                    >
                                        <Edit size={16} />
                                    </button>
                                    <button
                                        onClick={() => handleDelete(type.id)}
                                        className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                                    >
                                        <Trash size={16} />
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingType ? 'Edit Card Type' : 'New Card Type'}
            >
                <form onSubmit={handleSave} className="space-y-4">
                    <Input
                        label="Name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                    />
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                        <div className="flex gap-2 items-center">
                            <input
                                type="color"
                                value={formData.color}
                                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                className="h-10 w-20 p-1 border rounded"
                            />
                            <span className="text-sm text-gray-500">{formData.color}</span>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                        <Button variant="secondary" onClick={() => setIsModalOpen(false)} type="button">
                            Cancel
                        </Button>
                        <Button type="submit">
                            Save
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};
