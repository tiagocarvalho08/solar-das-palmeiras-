import React from 'react';
import type { Card } from '../api/kanbanApi';
import { useTranslation } from 'react-i18next';
import { Calendar, User, Share2Icon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface CardItemProps {
    card: Card;
    onClick: () => void;
}

export const CardItem: React.FC<CardItemProps> = ({ card, onClick }) => {
    const { t } = useTranslation(['kanban', 'common']);

    const formatDate = (dateString?: string) => {
        if (!dateString) return null;
        try {
            return format(new Date(dateString), 'dd MMM', { locale: ptBR });
        } catch (e) {
            return null;
        }
    };

    return (
        <div
            onClick={onClick}
            className="group bg-white p-3 rounded-md border border-gray-200 shadow-sm hover:border-blue-400 hover:shadow-md transition-all cursor-pointer select-none"
        >
            <div className="flex justify-between items-start mb-2">
                <div className="flex flex-col gap-1 w-full mr-2">
                    <div className="flex items-center gap-2 flex-wrap">
                        {card.type && (
                            <span
                                className="text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider w-fit"
                                style={{ backgroundColor: `${card.type.color}20`, color: card.type.color }}
                                title="Type"
                            >
                                {card.type.name}
                            </span>
                        )}
                        {card.isCommunity && (
                            <span title={t('kanban:card.isCommunity')} className="text-amber-500 flex-shrink-0">
                                <Share2Icon size={14} />
                            </span>
                        )}
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider w-fit ${card.status === 'DONE' ? 'bg-green-100 text-green-700' :
                            card.status === 'DOING' ? 'bg-blue-100 text-blue-700' :
                                card.status === 'CANCELED' ? 'bg-red-100 text-red-700' :
                                    card.status === 'BLOCKED' ? 'bg-red-600 text-white' :
                                        'bg-gray-100 text-gray-600'
                            }`}>
                            {card.status}
                        </span>
                    </div>
                    <h4 className="text-sm font-medium text-gray-800 line-clamp-2 transition-colors group-hover:text-blue-600">
                        {card.title}
                    </h4>
                    {card.parent && (
                        <div className="text-[10px] text-gray-400 flex items-center gap-1">
                            <span className="font-bold">Parent:</span> #{card.parent.order || '?'}: {card.parent.title.substring(0, 15)}...
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-50">
                {card.points > 0 && (
                    <span className="flex items-center text-[10px] font-bold bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded border border-purple-100 uppercase tracking-tighter">
                        {card.points} pts
                    </span>
                )}

                {card.targetDate && (
                    <span className="flex items-center text-[10px] font-medium text-gray-400 gap-1">
                        <Calendar size={10} />
                        {formatDate(card.targetDate)}
                    </span>
                )}

                {card.assignee && (
                    <span
                        className="flex items-center text-[10px] text-gray-500 font-medium ml-auto bg-gray-50 px-1.5 py-0.5 rounded-full border border-gray-100"
                        title={card.assignee.fullName}
                    >
                        <User size={10} className="mr-1" />
                        {card.assignee.preferredName || card.assignee.fullName.split(' ')[0]}
                    </span>
                )}
            </div>
        </div>
    );
};
