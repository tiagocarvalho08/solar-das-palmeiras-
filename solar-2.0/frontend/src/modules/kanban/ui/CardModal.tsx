import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Modal, Button, Input, TextArea, useToast, ConfirmDialog, DatePicker, Checkbox, Select, AsyncSelect } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { Lane, SquadMember, CardType, Card, CardComment } from '../api/kanbanApi';
import { useTranslation } from 'react-i18next';
import { User, MessageSquare, Trash2, Clock, ShieldCheck, Layout } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { extractErrorMessage } from '../../../core/utils/error';


interface CardModalProps {
    cardId: string;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: () => void;
}

export const CardModal: React.FC<CardModalProps> = ({ cardId, isOpen, onClose, onUpdate }) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { success, error: showError } = useToast();

    const [card, setCard] = useState<Card | null>(null);
    const [comments, setComments] = useState<CardComment[]>([]);
    const [loading, setLoading] = useState(true);

    const [availableLanes, setAvailableLanes] = useState<Lane[]>([]);
    const [squadMembers, setSquadMembers] = useState<SquadMember[]>([]);
    const [cardTypes, setCardTypes] = useState<CardType[]>([]);
    const [allCards, setAllCards] = useState<Card[]>([]);

    // Comments state
    const [commentContent, setCommentContent] = useState('');
    const [isInternal, setIsInternal] = useState(false);

    // Inline editing states
    const [editingField, setEditingField] = useState<string | null>(null);
    const [tempValue, setTempValue] = useState<any>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const loadCardDetails = async () => {
        setLoading(true);
        try {
            const [cardData, commentsData] = await Promise.all([
                kanbanApi.getCardById(cardId),
                kanbanApi.getCardComments(cardId),
            ]);
            setCard(cardData);
            setComments(commentsData);

            // Fetch aux data if we have sprintId/squadId info
            if (cardData.lane?.sprintId) {
                kanbanApi.getLanesBySprintId(cardData.lane.sprintId).then(setAvailableLanes).catch(console.error);
            }
            if (cardData.lane?.sprint?.squadId) {
                const squadId = cardData.lane.sprint.squadId;
                kanbanApi.getSquadMembers(squadId).then(setSquadMembers).catch(console.error);
                kanbanApi.getCardTypesBySquad(squadId).then(setCardTypes).catch(console.error);
                kanbanApi.getCardsBySquad(squadId).then(setAllCards).catch(console.error);
            }
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && cardId) {
            loadCardDetails();
        }
    }, [isOpen, cardId]);

    const handleUpdateField = async (field: keyof Card | 'title', value: any) => {
        if (!card) return;

        // Optimistic update locally? 
        // For simplicity and safety, let's wait for server response or just reload.
        // But to prevent UI flicker, let's update local state first if success.

        try {
            await kanbanApi.updateCard(cardId, { [field]: value });
            // success(t('kanban:card.updateSuccess')); // Too noisy for inline edits? Maybe just for critical ones.

            setCard({ ...card, [field]: value });
            // onUpdate(); // Removed to prevent API spam. We update on close.
            setEditingField(null);
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
            // Revert changes? Reload card
            loadCardDetails();
        }
    };

    const handleDelete = async () => {
        try {
            await kanbanApi.deleteCard(cardId);
            success(t('kanban:card.deleteSuccess'));
            onClose();
            onUpdate();
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        }
    };

    const handleAddComment = async () => {
        if (!commentContent.trim()) return;

        try {
            await kanbanApi.addCardComment(cardId, {
                content: commentContent,
                type: isInternal ? 'INTERNAL' : 'PUBLIC',
            });
            setCommentContent('');
            setIsInternal(false);
            const newComments = await kanbanApi.getCardComments(cardId);
            setComments(newComments);
        } catch (error) {
            const errorMessage = extractErrorMessage(error, t);
            showError(errorMessage);
        }
    };

    // Render helpers for inline fields
    const renderTitle = () => {
        if (editingField === 'title') {
            return (
                <div className="w-full mr-8">
                    <Input
                        value={tempValue}
                        onChange={(e) => setTempValue(e.target.value)}
                        autoFocus
                        onBlur={() => {
                            if (tempValue !== card?.title) {
                                handleUpdateField('title', tempValue);
                            } else {
                                setEditingField(null);
                            }
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.currentTarget.blur();
                            } else if (e.key === 'Escape') {
                                setEditingField(null);
                            }
                        }}
                        className="font-semibold text-lg"
                    />
                </div>
            );
        }
        return (
            <div
                className="cursor-text hover:bg-gray-50/10 px-2 -mx-2 rounded transition-colors w-full truncate mr-8"
                onClick={() => {
                    setTempValue(card?.title);
                    setEditingField('title');
                }}
                title={t('common:clickToEdit')}
            >
                {card?.title}
            </div>
        );
    };

    if (!isOpen) return null;

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={card ? renderTitle() : ''}
            size="lg"
        >
            {loading ? (
                <div className="p-8 text-center">{t('common:loading')}</div>
            ) : card && (
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Main Content */}
                    <div className="flex-1 min-w-0 space-y-6">
                        {/* Description */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                                    {t('kanban:card.description')}
                                </h3>
                            </div>

                            {editingField === 'description' ? (
                                <div className="space-y-2">
                                    <TextArea
                                        value={tempValue}
                                        onChange={(e) => setTempValue(e.target.value)}
                                        autoFocus
                                        rows={6}
                                        onBlur={() => {
                                            if (tempValue !== card.description) {
                                                handleUpdateField('description', tempValue);
                                            } else {
                                                setEditingField(null);
                                            }
                                        }}
                                    />
                                    <div className="text-xs text-gray-400 text-right">
                                        {t('common:clickOutsideToSave')}
                                    </div>
                                </div>
                            ) : (
                                <div
                                    className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-3 rounded-md border border-gray-200 text-sm min-h-[100px] cursor-text hover:bg-gray-100 transition-colors prose prose-sm max-w-none break-all"
                                    onClick={() => {
                                        setTempValue(card.description || '');
                                        setEditingField('description');
                                    }}
                                    title={t('common:clickToEdit')}
                                >
                                    {card.description ? <ReactMarkdown>{card.description}</ReactMarkdown> : <span className="text-gray-400 italic">{t('common:noDescription')}</span>}
                                </div>
                            )}
                        </div>

                        <div className="space-y-4 pt-4 border-t border-gray-100">
                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                                <MessageSquare size={16} />
                                {t('kanban:comment.title')}
                            </h3>

                            <div className="space-y-6">
                                {comments.map((comment) => (
                                    <div key={comment.id} className="flex gap-3 group">
                                        {/* Avatar */}
                                        <div className="flex-shrink-0 w-8 h-8 rounded bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-xs select-none">
                                            {comment.author.fullName.charAt(0)}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="text-sm font-bold text-gray-900">
                                                    {comment.author.fullName}
                                                </span>
                                                <span className="text-xs text-gray-400">
                                                    {format(new Date(comment.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                                                </span>
                                                {comment.type === 'INTERNAL' && (
                                                    <span className="ml-auto flex items-center gap-1 text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium" title={t('kanban:comment.internal')}>
                                                        <ShieldCheck size={10} />
                                                        Internal
                                                    </span>
                                                )}
                                            </div>
                                            <div className={`text-sm text-gray-700 leading-relaxed ${comment.type === 'INTERNAL' ? 'bg-amber-50 p-2 rounded border border-amber-100' : ''} prose prose-sm max-w-none break-all`}>
                                                <ReactMarkdown>{comment.content}</ReactMarkdown>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 flex gap-3">
                                <div className="flex-shrink-0 w-8 h-8 rounded bg-purple-100 flex items-center justify-center text-purple-600 font-bold text-xs">
                                    <User size={16} />
                                </div>
                                <div className="flex-1 space-y-2">
                                    <TextArea
                                        placeholder={t('kanban:comment.placeholder')}
                                        value={commentContent}
                                        onChange={(e) => setCommentContent(e.target.value)}
                                        rows={2}
                                        className="min-h-[60px]"
                                    />
                                    <div className="flex items-center justify-between">
                                        <Checkbox
                                            label={t('kanban:comment.internal')}
                                            checked={isInternal}
                                            onChange={(e) => setIsInternal(e.target.checked)}
                                        />
                                        <Button size="sm" onClick={handleAddComment} disabled={!commentContent.trim()}>
                                            {t('common:send')}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar Details */}
                    <div className="w-full md:w-64 space-y-6 pl-0 md:pl-6 md:border-l md:border-gray-100">
                        <div className="space-y-4">
                            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest pb-1 border-b border-gray-100">
                                {t('common:details')}
                            </h3>

                            <div className="space-y-4">
                                {/* Status & Lane */}
                                <div className="space-y-4">
                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                            <Layout size={12} />
                                            {t('kanban:card.lane')}
                                        </label>
                                        <Select
                                            value={card.laneId}
                                            options={availableLanes.map(l => ({ label: l.name, value: l.id }))}
                                            onChange={(e) => handleUpdateField('laneId', e.target.value)}
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                            <div className="w-3 h-3 rounded bg-blue-500 opacity-60" />
                                            {t('kanban:card.type')}
                                        </label>
                                        <Select
                                            value={card.typeId || ''}
                                            options={[
                                                { label: t('common:select'), value: '' },
                                                ...cardTypes.map(t => ({ label: t.name, value: t.id }))
                                            ]}
                                            onChange={(e) => handleUpdateField('typeId', e.target.value)}
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                            <div className="w-3 h-3 rounded-full border border-current opacity-60" />
                                            {t('kanban:card.status')}
                                        </label>
                                        <Select
                                            value={card.status}
                                            options={[
                                                { label: 'TODO', value: 'TODO' },
                                                { label: 'DOING', value: 'DOING' },
                                                { label: 'DONE', value: 'DONE' },
                                                { label: 'CANCELED', value: 'CANCELED' },
                                                { label: 'BLOCKED', value: 'BLOCKED' },
                                            ]}
                                            onChange={(e) => handleUpdateField('status', e.target.value)}
                                            className="w-full"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                            <div className="w-3 h-3 border border-gray-400 rounded-sm" />
                                            Parent Card
                                        </label>
                                        <AsyncSelect<Card>
                                            value={allCards.find(c => c.id === card.parentId) || null}
                                            onChange={(selected) => handleUpdateField('parentId', selected?.id || null)}
                                            loadOptions={async (query) => {
                                                return allCards.filter(c =>
                                                    c.id !== card.id &&
                                                    (c.title.toLowerCase().includes(query.toLowerCase()) ||
                                                        String(c.order).includes(query))
                                                );
                                            }}
                                            getOptionLabel={(c) => `#${c.order} [${c.type?.name || 'No Type'}] ${c.title}`}
                                            getOptionValue={(c) => c.id}
                                            placeholder={allCards.length ? t('common:select') : t('common:loading')}
                                            key={`parent-select-${allCards.length}`}
                                            className="w-full"
                                        />
                                    </div>
                                </div>

                                {/* Assignee */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                        <User size={12} />
                                        {t('kanban:card.assignee')}
                                    </label>
                                    <Select
                                        value={card.assigneeId || ''}
                                        options={[
                                            { label: t('common:unassigned'), value: '' },
                                            ...squadMembers.map(m => ({ label: m.user?.fullName || 'Unknown', value: m.userId }))
                                        ]}
                                        onChange={(e) => handleUpdateField('assigneeId', e.target.value || null)}
                                        className="w-full"
                                    />
                                </div>

                                {/* Date */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                        <Clock size={12} />
                                        {t('kanban:card.targetDate')}
                                    </label>
                                    <div className="w-full">
                                        <DatePicker
                                            value={card.targetDate ? card.targetDate.split('T')[0] : ''}
                                            onChange={(date) => {
                                                if (date !== (card.targetDate ? card.targetDate.split('T')[0] : '')) {
                                                    handleUpdateField('targetDate', date);
                                                }
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Points */}
                                <div className="flex flex-col gap-1">
                                    <label className="text-xs font-medium text-gray-500 flex items-center gap-1">
                                        <div className="w-3 h-3 bg-purple-500 rounded-sm" />
                                        {t('kanban:card.points')}
                                    </label>
                                    {editingField === 'points' ? (
                                        <Input
                                            type="number"
                                            value={tempValue}
                                            onChange={(e) => setTempValue(parseInt(e.target.value) || 0)}
                                            autoFocus
                                            onBlur={() => {
                                                if (tempValue !== card.points) {
                                                    handleUpdateField('points', tempValue);
                                                } else {
                                                    setEditingField(null);
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.currentTarget.blur();
                                                }
                                            }}
                                        />
                                    ) : (
                                        <span
                                            className="text-sm font-bold text-gray-900 bg-gray-50 px-3 py-2 rounded border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors w-full block"
                                            onClick={() => {
                                                setTempValue(card.points);
                                                setEditingField('points');
                                            }}
                                            title={t('common:clickToEdit')}
                                        >
                                            {card.points || 0}
                                        </span>
                                    )}
                                </div>

                                {/* Community Checkbox */}
                                <div className="flex items-center gap-2 pt-2">
                                    <input
                                        type="checkbox"
                                        id="isCommunityCheck"
                                        checked={card.isCommunity}
                                        onChange={(e) => handleUpdateField('isCommunity', e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                    />
                                    <label htmlFor="isCommunityCheck" className="text-sm text-gray-700 cursor-pointer select-none">
                                        {t('kanban:card.isCommunity')}
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 space-y-2">
                            <Button variant="ghost" className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setShowDeleteConfirm(true)}>
                                <Trash2 size={16} className="mr-2" />
                                {t('common:delete')}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            <ConfirmDialog
                isOpen={showDeleteConfirm}
                title={t('common:delete')}
                description={t('kanban:card.deleteConfirm') || ''}
                onConfirm={handleDelete}
                onCancel={() => setShowDeleteConfirm(false)}
                variant="danger"
            />
        </Modal>
    );
};
