import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Input, Button } from '../../../core/ui';
import { Trash2, Search, RotateCcw } from 'lucide-react';
import { kanbanApi } from '../api/kanbanApi';
import type { Card } from '../api/kanbanApi';

interface KanbanTrashModalProps {
    isOpen: boolean;
    onClose: () => void;
    squadId: string;
    squadName: string;
    onRestore?: () => void;
}

export const KanbanTrashModal: React.FC<KanbanTrashModalProps> = ({
    isOpen,
    onClose,
    squadId,
    squadName,
    onRestore
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const [cards, setCards] = useState<Card[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchCanceledCards = async () => {
        if (!squadId) return;
        setLoading(true);
        try {
            const allCards = await kanbanApi.getCardsBySquad(squadId);
            const canceled = allCards.filter(c => c.status === 'CANCELED');
            setCards(canceled);
        } catch (error) {
            console.error('Failed to fetch canceled cards', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchCanceledCards();
        }
    }, [isOpen, squadId]);

    const handleRestore = async (cardId: string) => {
        try {
            await kanbanApi.updateCard(cardId, { status: 'TODO' });
            await fetchCanceledCards();
            if (onRestore) onRestore();
        } catch (error) {
            console.error('Failed to restore card', error);
        }
    };

    const filteredCards = cards.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={
                <div className="flex items-center gap-2">
                    <Trash2 size={20} className="text-red-500" />
                    <span>{`${t('kanban:trash.title')} - ${squadName}`}</span>
                </div>
            }
            size="xl"
        >
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            placeholder={t('kanban:trash.searchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </div>

                <div className="border rounded-lg overflow-hidden bg-white">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 text-gray-600 font-bold border-b">
                            <tr>
                                <th className="px-4 py-3 w-1/3">{t('kanban:card.titleLabel')}</th>
                                <th className="px-4 py-3">{t('kanban:card.description')}</th>
                                <th className="px-4 py-3 text-right">{t('common:details')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {loading ? (
                                <tr>
                                    <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                                        {t('common:loading')}
                                    </td>
                                </tr>
                            ) : filteredCards.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-4 py-8 text-center text-gray-500 italic">
                                        {t('kanban:trash.noCards')}
                                    </td>
                                </tr>
                            ) : (
                                filteredCards.map(card => (
                                    <tr key={card.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-gray-900">{card.title}</td>
                                        <td className="px-4 py-3 text-gray-500 truncate max-w-md">
                                            {card.description || <span className="italic opacity-50">{t('common:noDescription')}</span>}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                onClick={() => handleRestore(card.id)}
                                                title={t('kanban:trash.restore')}
                                            >
                                                <RotateCcw size={16} />
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Modal>
    );
};
