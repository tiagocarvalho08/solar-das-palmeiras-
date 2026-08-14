import React, { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../../core/ui';
import { kanbanApi } from '../api/kanbanApi';
import type { ChatThreadItem } from '../api/kanbanApi';
import { Send, MessageSquare, ArrowLeft, Loader2, Pin, PinOff } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { useAuth } from '../../auth/context/AuthContext';

interface SquadChatProps {
    squadId: string;
    sprintId?: string;
    isOpen: boolean;
    onClose: () => void;
    isPinned: boolean;
    onPinToggle: () => void;
    lastReadAt?: Date | null;
    onMarkRead?: () => void;
}

export const SquadChat: React.FC<SquadChatProps> = ({
    squadId,
    sprintId,
    isOpen,
    onClose,
    isPinned,
    onPinToggle,
    lastReadAt,
    onMarkRead
}) => {
    const { t } = useTranslation(['kanban', 'common']);
    const { error } = useToast();
    const { user } = useAuth();
    const [threads, setThreads] = useState<ChatThreadItem[]>([]);
    const [selectedThread, setSelectedThread] = useState<ChatThreadItem | null>(null);
    const [loading, setLoading] = useState(false);

    // For Thread View
    const [threadMessages, setThreadMessages] = useState<any[]>([]); // SquadMessage[] or CardComment[]
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const unreadRef = useRef<HTMLDivElement>(null);

    const fetchChat = async () => {
        setLoading(true);
        try {
            const data = await kanbanApi.getSquadChat(squadId, sprintId);
            setThreads(data);
        } catch (err) {
            error(t('common:error'));
        } finally {
            setLoading(false);
        }
    };

    const fetchThreadDetails = async (item: ChatThreadItem) => {
        setLoading(true);
        // Reset messages initially to avoid flicker
        setThreadMessages([]);

        if (item.type === 'MESSAGE') {
            // Already have replies in item.data.replies
            setThreadMessages(item.data.replies || []);
            setLoading(false);
        } else {
            // Fetch Card comments
            try {
                const comments = await kanbanApi.getCardComments(item.id);
                setThreadMessages(comments);
            } catch (err) { error(t('common:error')); }
            finally { setLoading(false); }
        }
    };

    // Initial Fetch & Mark Read
    useEffect(() => {
        if (isOpen || isPinned) {
            fetchChat();
            if (onMarkRead) {
                kanbanApi.markChatRead(squadId).then(onMarkRead);
            }
        }
    }, [isOpen, isPinned, squadId, sprintId]);

    useEffect(() => {
        if (selectedThread) {
            fetchThreadDetails(selectedThread);
        }
    }, [selectedThread]);

    // Scroll Logic
    useEffect(() => {
        if (unreadRef.current) {
            unreadRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [threadMessages, selectedThread]);

    const handleSendMessage = async () => {
        if (!newMessage.trim()) return;

        try {
            const tempAuthor = {
                id: user?.id,
                fullName: user?.preferredName || user?.fullName || 'Me'
            };

            if (selectedThread) {
                // Reply
                if (selectedThread.type === 'MESSAGE') {
                    const reply = await kanbanApi.createSquadMessage(squadId, {
                        content: newMessage,
                        parentMessageId: selectedThread.id
                    });
                    // Optimistic update with correct author
                    const enrichedReply = { ...reply, author: tempAuthor };
                    setThreadMessages([...threadMessages, enrichedReply]);
                } else {
                    const comment = await kanbanApi.addCardComment(selectedThread.id, {
                        content: newMessage,
                        type: 'PUBLIC' // Default
                    });
                    // Optimistic update
                    const enrichedComment = { ...comment, author: tempAuthor };
                    setThreadMessages([...threadMessages, enrichedComment]);
                }
            } else {
                // New Thread (Message)
                await kanbanApi.createSquadMessage(squadId, { content: newMessage, sprintId });
                fetchChat();
            }
            setNewMessage('');
            if (selectedThread && selectedThread.type === 'MESSAGE') fetchChat();
        } catch (err) {
            error(t('common:error'));
        }
    };

    if (!isOpen && !isPinned) return null;

    const isUnread = (createdAt: string) => {
        if (!lastReadAt) return true;
        return new Date(createdAt) > new Date(lastReadAt);
    };

    return (
        <div className={`flex flex-col h-full bg-white border-l shadow-xl z-50 transition-all ${isPinned ? 'w-80 border-l-0 shadow-none' : 'w-80 fixed right-0 top-0 bottom-0'}`}>
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
                {selectedThread ? (
                    <div className="flex items-center gap-2">
                        <button onClick={() => setSelectedThread(null)} className="p-1 hover:bg-gray-200 rounded text-gray-600">
                            <ArrowLeft size={18} />
                        </button>
                        <h3 className="font-semibold truncate w-40 text-sm" title={selectedThread.content}>
                            {selectedThread.type === 'CARD' ? `${t('kanban:card.label')}: ${selectedThread.content}` : t('kanban:chat.thread')}
                        </h3>
                    </div>
                ) : (
                    <h3 className="font-semibold text-lg text-gray-800">{t('kanban:chat.title')}</h3>
                )}

                <div className="flex items-center gap-1">
                    <button
                        onClick={onPinToggle}
                        className={`p-1.5 rounded hover:bg-gray-200 ${isPinned ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
                        title="Pin Chat"
                    >
                        {isPinned ? <PinOff size={16} /> : <Pin size={16} />}
                    </button>
                    {!isPinned && (
                        <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded">×</button>
                    )}
                </div>
            </div>

            {/* List or Thread View */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {loading && !threadMessages.length && threads.length === 0 ? (
                    <div className="flex justify-center p-4">
                        <Loader2 className="animate-spin text-blue-500" />
                    </div>
                ) : !selectedThread ? (
                    // Threads List
                    threads.length === 0 ? (
                        <div className="text-center text-gray-400 mt-10">{t('kanban:chat.empty')}</div>
                    ) : (
                        threads.map(thread => (
                            <div
                                key={`${thread.type}-${thread.id}`}
                                onClick={() => setSelectedThread(thread)}
                                className={`p-3 rounded-lg border cursor-pointer transition-all ${isUnread(thread.createdAt) ? 'bg-white border-blue-200 shadow-sm ring-1 ring-blue-50' : 'bg-white border-gray-100 hover:border-blue-200'}`}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className={`text-[10px] px-1.5 rounded font-bold ${thread.type === 'CARD' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                        {thread.type === 'CARD' ? t('kanban:chat.card') : t('kanban:chat.chat')}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-gray-400 flex flex-col items-end leading-tight">
                                            <span>{new Date(thread.createdAt).toLocaleDateString()}</span>
                                            <span>{new Date(thread.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                        </span>
                                    </div>
                                </div>
                                <div className={`text-sm text-gray-800 line-clamp-2 mb-2 ${isUnread(thread.createdAt) ? 'font-semibold' : 'font-medium'}`}>
                                    <ReactMarkdown>{thread.content}</ReactMarkdown>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 text-[10px] text-gray-500">
                                    <div className="flex items-center gap-1 bg-gray-100 px-1.5 py-0.5 rounded">
                                        <MessageSquare size={10} />
                                        <span>
                                            {thread.type === 'MESSAGE'
                                                ? (thread.data.replies?.length || 0)
                                                : (thread.commentsCount || 0)
                                            }
                                        </span>
                                    </div>

                                    {thread.type === 'CARD' && (
                                        <>
                                            {thread.laneName && (
                                                <span className="bg-orange-50 text-orange-700 px-1.5 py-0.5 rounded border border-orange-100 font-medium">
                                                    {thread.laneName}
                                                </span>
                                            )}
                                            <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-100 font-medium">
                                                {thread.status}
                                            </span>
                                        </>
                                    )}

                                    {thread.type === 'MESSAGE' && (
                                        <span className="ml-auto text-gray-400 truncate max-w-[80px]">{t('kanban:chat.by')} {thread.author?.fullName || t('kanban:common.unknown')}</span>
                                    )}
                                </div>
                            </div>
                        ))
                    )
                ) : (
                    // Thread Messages
                    <div className="space-y-4">
                        {/* Parent Context if Card */}
                        {selectedThread.type === 'CARD' && (
                            <div className="bg-blue-50 p-3 rounded text-sm text-blue-800 mb-4 border border-blue-100">
                                <p className="font-bold">{selectedThread.content}</p>
                                <div className="flex gap-2 mt-2">
                                    {selectedThread.laneName && (
                                        <span className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                                            {selectedThread.laneName}
                                        </span>
                                    )}
                                    <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                                        {selectedThread.status}
                                    </span>
                                </div>
                            </div>
                        )}
                        {/* Original Message if Message Type */}
                        {selectedThread.type === 'MESSAGE' && (
                            <div className="bg-white border p-3 rounded-lg mb-4 shadow-sm">
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-[10px] uppercase font-bold text-gray-600">
                                        {selectedThread.author?.fullName?.[0] || 'U'}
                                    </div>
                                    <div className="flex flex-col leading-none">
                                        <span className="text-xs font-bold text-gray-800">{selectedThread.author?.fullName}</span>
                                        <span className="text-[10px] text-gray-400 mt-0.5">{new Date(selectedThread.createdAt).toLocaleString()}</span>
                                    </div>
                                </div>
                                <div className="text-sm text-gray-700 prose prose-sm max-w-none">
                                    <ReactMarkdown>{selectedThread.content}</ReactMarkdown>
                                </div>
                            </div>
                        )}

                        {/* Replies */}
                        {threadMessages.map((msg: any, idx) => {
                            const unread = isUnread(msg.createdAt);
                            const isFirstUnread = unread && (!threadMessages[idx - 1] || !isUnread(threadMessages[idx - 1].createdAt));

                            return (
                                <div key={msg.id || idx} className={`flex gap-3 ${unread ? 'relative' : ''}`} ref={isFirstUnread ? unreadRef : null}>
                                    {unread && isFirstUnread && <div className="w-full h-px bg-red-200 absolute -top-2 flex items-center justify-center"><span className="bg-red-50 text-red-500 text-[10px] px-2 rounded-full">{t('kanban:chat.newMessages')}</span></div>}
                                    <div className="w-8 h-8 bg-white border border-gray-200 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold text-gray-600 shadow-sm uppercase">
                                        {msg.author?.fullName?.[0] || 'U'}
                                    </div>
                                    <div className="flex-1">
                                        <div className="bg-white border rounded-lg p-3 rounded-tl-none shadow-sm">
                                            <div className="flex justify-between items-baseline mb-1">
                                                <span className="text-xs font-bold text-gray-700">{msg.author?.fullName || t('kanban:common.unknown')}</span>
                                                <span className="text-[10px] text-gray-400">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                            </div>
                                            <div className="text-sm text-gray-800 prose prose-sm max-w-none">
                                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="p-3 border-t bg-white">
                <div className="relative">
                    <textarea
                        className="w-full resize-none border-gray-300 rounded-lg pr-10 text-sm focus:ring-blue-500 focus:border-blue-500 min-h-[40px] py-2"
                        rows={1}
                        placeholder={selectedThread ? t('kanban:chat.replyPlaceholder') : t('kanban:chat.newPlaceholder')}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSendMessage();
                            }
                        }}
                    />
                    <button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim()}
                        className="absolute right-2 bottom-1.5 p-1.5 text-blue-600 hover:bg-blue-50 rounded-full disabled:opacity-50 transition-colors"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
};
