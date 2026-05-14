import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMask } from '@react-input/mask';
import { Bot, Send } from 'lucide-react';
import { aiAssessmentApi } from '../api/aiAssessmentApi';
import { MarkdownViewer, AudioRecorder } from '../../../core/ui';
import { toast } from 'react-toastify';

interface Message {
    role: 'system' | 'user' | 'ai';
    content: string;
    createdAt?: string;
    parsed?: any;
    status?: 'sent' | 'error';
}

export const InterviewChat: React.FC = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const phoneMaskRef = useMask({ mask: '(__) _____-____', replacement: { _: /\d/ } });

    const [participant, setParticipant] = useState<any>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [isProcessingSummary, setIsProcessingSummary] = useState(false);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [modalMode, setModalMode] = useState<'register' | 'edit'>('register');
    const [isRegistered, setIsRegistered] = useState(false);
    const [isCompleted, setIsCompleted] = useState(false);

    const chatContainerRef = useRef<HTMLDivElement>(null);

    // Form states
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        department: '',
        role: ''
    });

    useEffect(() => {
        if (token) {
            loadInterview(token);
        } else {
            setModalMode('register');
            setShowAuthModal(true);
        }
    }, [token]);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages, isTyping]);

    const loadInterview = async (t: string) => {
        try {
            setLoading(true);
            const data = await aiAssessmentApi.getInterview(t);
            setParticipant(data.participant);
            
            // Se a entrevista já estiver concluída, mostramos a tela de agradecimento
            if (data.participant.status === 'completed' || data.participant.status === 'analyzed') {
                setIsCompleted(true);
            }
            
            const history = data.history.map((m: any) => {
                let parsed = null;
                if (m.role === 'ai') {
                    try { parsed = JSON.parse(m.content); } catch (e) { /* ignore */ }
                }
                return { ...m, parsed, status: 'sent' };
            });
            
            setMessages(history);

            // Se não tem histórico, iniciar chat
            if (history.length === 0) {
                sendInitialMessage(data.participant.id);
            }
        } catch (error) {
            toast.error('Erro ao carregar entrevista. Token inválido?');
            setShowAuthModal(true);
        } finally {
            setLoading(false);
        }
    };

    const sendInitialMessage = async (id: string) => {
        setIsTyping(true);
        try {
            const response = await aiAssessmentApi.sendChat(id, 'INICIAR ENTREVISTA');
            setMessages([{ role: 'ai', content: JSON.stringify(response), parsed: response, status: 'sent' }]);
        } catch (error) {
            toast.error('Erro ao iniciar conversa');
        } finally {
            setIsTyping(false);
        }
    };

    const handleSendMessage = async (textOverride?: string) => {
        const text = textOverride || inputValue;
        if (!text.trim() || !participant || isTyping) return;

        const newMessage: Message = { role: 'user', content: text, status: 'sent' };
        setMessages(prev => [...prev, newMessage]);
        setInputValue('');
        setIsTyping(true);

        try {
            const response = await aiAssessmentApi.sendChat(participant.id, text);
            setMessages(prev => [...prev, { role: 'ai', content: JSON.stringify(response), parsed: response, status: 'sent' }]);
        } catch (error) {
            toast.error('Erro ao enviar mensagem');
            setMessages(prev => {
                const updated = [...prev];
                const lastUserMsg = [...updated].reverse().find(m => m.role === 'user');
                if (lastUserMsg) lastUserMsg.status = 'error';
                return updated;
            });
        } finally {
            setIsTyping(false);
        }
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (modalMode === 'register') {
                await aiAssessmentApi.register(formData);
                setIsRegistered(true);
                toast.success('Solicitação enviada!');
            } else {
                const updated = await aiAssessmentApi.updateParticipant(participant.id, formData);
                setParticipant(updated);
                toast.success('Perfil atualizado!');
                setShowAuthModal(false);
            }
        } catch (error) {
            toast.error('Erro ao processar solicitação');
        } finally {
            setLoading(false);
        }
    };

    const handleCompleteInterview = async () => {
        if (!participant || !window.confirm('Deseja realmente finalizar a entrevista e gerar os insights?')) return;
        
        setIsProcessingSummary(true);
        try {
            await aiAssessmentApi.completeInterview(participant.id);
            toast.success('Entrevista finalizada com sucesso!');
            setIsCompleted(true);
        } catch (error) {
            toast.error('Erro ao finalizar entrevista.');
        } finally {
            setIsProcessingSummary(false);
        }
    };

    const openEditProfile = () => {
        setFormData({
            name: participant.name,
            email: participant.email,
            phone: participant.phone || '',
            department: participant.department || '',
            role: participant.role || ''
        });
        setModalMode('edit');
        setShowAuthModal(true);
    };

    if (loading && !participant) {
        return <div className="h-screen w-screen flex items-center justify-center bg-[#0f172a] text-white">Carregando...</div>;
    }

    return (
        <div className="bg-[#0f172a] text-slate-200 h-screen w-screen overflow-hidden flex flex-col items-center justify-center relative">
            {/* Background Effects */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-teal-900/40 blur-[120px] pointer-events-none animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/30 blur-[150px] pointer-events-none animate-pulse"></div>

            {/* Processing Overlay */}
            {isProcessingSummary && (
                <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-slate-900/90 backdrop-blur-2xl">
                    <div className="relative mb-8">
                        <div className="w-24 h-24 rounded-full border-4 border-teal-500/20 border-t-teal-500 animate-spin"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <Bot className="text-teal-400 animate-pulse" size={40} />
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Gerando Diagnóstico...</h2>
                    <p className="text-slate-400 text-center max-w-xs">
                        Nossa IA está analisando sua entrevista para extrair os melhores insights operacionais.
                    </p>
                    <div className="mt-8 flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:-0.3s]"></div>
                        <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce [animation-delay:-0.15s]"></div>
                        <div className="w-2 h-2 rounded-full bg-teal-500 animate-bounce"></div>
                    </div>
                </div>
            )}

            {/* Completion Screen */}
            {isCompleted && (
                <div className="absolute inset-0 z-[110] flex flex-col items-center justify-center bg-[#0f172a] p-6 text-center">
                    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-teal-900/20 blur-[120px] pointer-events-none"></div>
                    <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/10 blur-[150px] pointer-events-none"></div>

                    <div className="max-w-md w-full glass rounded-3xl p-10 border-white/10 shadow-2xl relative z-10 animate-in fade-in zoom-in duration-500">
                        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-300 flex items-center justify-center mx-auto mb-8 shadow-lg shadow-teal-500/20">
                            <Bot className="text-white" size={40} />
                        </div>
                        
                        <h2 className="text-3xl font-bold text-white mb-4">Entrevista Concluída!</h2>
                        <p className="text-slate-300 mb-8 leading-relaxed">
                            Obrigado, <span className="text-teal-400 font-semibold">{participant?.name}</span>! 
                            Sua participação foi fundamental para mapearmos as oportunidades de melhoria em seu processo.
                        </p>

                        <div className="p-5 bg-teal-500/10 border border-teal-500/20 rounded-2xl mb-8">
                            <p className="text-teal-400 text-sm font-medium">
                                Seus insights já estão sendo processados e estarão disponíveis para a gestão da empresa em breve.
                            </p>
                        </div>

                        <p className="text-xs text-slate-500 uppercase tracking-widest">Você já pode fechar esta aba com segurança.</p>
                    </div>
                </div>
            )}

            <main className="w-full max-w-4xl h-[95vh] flex flex-col relative z-10 bg-slate-900/70 backdrop-blur-xl border border-white/10 md:rounded-3xl shadow-2xl overflow-hidden">
                {/* Header */}
                <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/5 backdrop-blur-md z-20">
                    <div className="flex items-center gap-3">
                        <div className="flex items-center mr-4">
                            <img 
                                src="/assets/ai-assessment/logo-client.png" 
                                alt="Empresa" 
                                className="h-10 w-auto object-contain"
                                onError={(e) => e.currentTarget.style.display = 'none'}
                            />
                        </div>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-300 flex items-center justify-center border border-white/20 shadow-lg shadow-teal-500/20">
                            <Bot className="text-white" size={20} />
                        </div>
                        <div>
                            <h1 className="font-semibold text-lg text-white leading-tight">AI Assessor</h1>
                            <p className="text-xs text-teal-400 font-medium uppercase tracking-wider">Entrevista Ativa</p>
                        </div>
                    </div>
                    
                    {participant && (
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={handleCompleteInterview} 
                                disabled={loading || isTyping || isProcessingSummary}
                                className="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/50 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                            >
                                <i className="fa-solid fa-check-double"></i> CONCLUIR ENTREVISTA
                            </button>
                            <button onClick={openEditProfile} className="flex items-center gap-3 hover:bg-white/5 p-2 rounded-xl transition-colors group">
                                <div className="text-right hidden sm:block">
                                    <p className="text-sm font-medium text-white group-hover:text-teal-400">{participant.name}</p>
                                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">{participant.role || 'Candidato'}</p>
                                </div>
                                <div className="w-9 h-9 rounded-full bg-teal-500/20 border border-teal-500/50 flex items-center justify-center text-teal-400 font-bold text-sm uppercase">
                                    {participant.name.charAt(0)}
                                </div>
                            </button>
                        </div>
                    )}
                </header>

                {/* Chat Area */}
                <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 scroll-smooth pb-32">
                    {messages.map((msg, i) => (
                        <div key={i} className={`flex w-full gap-4 max-w-3xl ${msg.role === 'user' ? 'ml-auto justify-end' : ''}`}>
                            {msg.role !== 'user' && (
                                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-300 flex-shrink-0 flex items-center justify-center mt-1">
                                    <Bot className="text-white" size={16} />
                                </div>
                            )}
                            <div className={`flex-1 flex flex-col ${msg.role === 'user' ? 'items-end' : ''}`}>
                                <div className={`p-4 text-[15px] leading-relaxed shadow-sm rounded-2xl ${
                                    msg.role === 'user' 
                                        ? 'bg-teal-600 text-white rounded-tr-none font-medium' 
                                        : 'bg-slate-800 border border-white/10 text-white rounded-tl-none font-medium shadow-lg'
                                }`}>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1">
                                            <MarkdownViewer 
                                                content={msg.parsed ? msg.parsed.message : msg.content} 
                                                className={`prose-invert prose-p:text-white prose-headings:text-white prose-strong:text-white prose-li:text-white ${msg.status === 'error' ? '!text-red-400' : ''}`}
                                            />
                                        </div>
                                        {msg.status === 'error' && (
                                            <div className="flex flex-col items-center gap-2 ml-4">
                                                <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-red-500 border border-red-500/50">
                                                    <i className="fa-solid fa-xmark"></i>
                                                </div>
                                                <button 
                                                    onClick={() => handleSendMessage(msg.content)}
                                                    className="text-[10px] font-bold text-red-400 hover:text-red-300 underline underline-offset-2"
                                                >
                                                    REENVIAR
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    
                                    {/* Componentes Interativos */}
                                    {msg.parsed?.interaction && (
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {(msg.parsed.interaction.type === 'single_choice' || msg.parsed.interaction.type === 'likert') && msg.parsed.interaction.options?.map((opt: any) => (
                                                <button 
                                                    key={opt.id}
                                                    disabled={loading || i < messages.length - 1}
                                                    onClick={() => handleSendMessage(opt.label)}
                                                    className="px-4 py-2 bg-white/10 hover:bg-teal-500/20 border border-white/10 hover:border-teal-500/50 rounded-xl text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                            {msg.parsed.interaction.type === 'multiple_choice' && (
                                                <div className="w-full space-y-3">
                                                    <div className="flex flex-wrap gap-2">
                                                        {msg.parsed.interaction.options?.map((opt: any) => {
                                                            const isSelected = selectedOptions.includes(opt.label);
                                                            const isLastMessage = i === messages.length - 1;
                                                            return (
                                                                <button 
                                                                    key={opt.id}
                                                                    disabled={loading || !isLastMessage}
                                                                    onClick={() => {
                                                                        setSelectedOptions(prev => 
                                                                            isSelected ? prev.filter(o => o !== opt.label) : [...prev, opt.label]
                                                                        );
                                                                    }}
                                                                    className={`px-4 py-2 border rounded-xl text-sm transition-all disabled:opacity-50 ${
                                                                        isSelected 
                                                                            ? 'bg-teal-500 border-teal-400 text-white shadow-lg shadow-teal-500/20' 
                                                                            : 'bg-white/10 border-white/10 text-white hover:bg-white/20'
                                                                    }`}
                                                                >
                                                                    {isSelected && <i className="fa-solid fa-check mr-2 text-xs"></i>}
                                                                    {opt.label}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                    {i === messages.length - 1 && selectedOptions.length > 0 && (
                                                        <button 
                                                            onClick={() => {
                                                                handleSendMessage(selectedOptions.join(', '));
                                                                setSelectedOptions([]);
                                                            }}
                                                            className="w-full py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-teal-600/20"
                                                        >
                                                            Confirmar Seleção ({selectedOptions.length})
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                            {msg.parsed.interaction.type === 'scale' && Array.from({ length: (msg.parsed.interaction.max || 10) - (msg.parsed.interaction.min || 1) + 1 }, (_, index) => (msg.parsed.interaction.min || 1) + index).map((num) => (
                                                <button 
                                                    key={num}
                                                    disabled={loading || i < messages.length - 1}
                                                    onClick={() => handleSendMessage(num.toString())}
                                                    className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-teal-500/20 border border-white/10 hover:border-teal-500/50 rounded-xl text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {num}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <span className="text-[10px] text-slate-500 mt-1 px-1">
                                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        </div>
                    ))}

                    {isTyping && (
                        <div className="flex w-full gap-4 max-w-3xl">
                            <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0 flex items-center justify-center mt-1">
                                <Bot className="text-white/50" size={16} />
                            </div>
                            <div className="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 py-3 flex items-center gap-1">
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <div className="absolute bottom-0 left-0 w-full p-4 pt-10 bg-gradient-to-t from-slate-900 via-slate-900/95 to-transparent z-30">
                    <div className="max-w-3xl mx-auto flex gap-2 relative">
                        <textarea 
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                            rows={1} 
                            placeholder="Digite sua resposta..." 
                            className="w-full bg-white/5 border border-white/10 text-white rounded-2xl py-3.5 pl-5 pr-28 focus:outline-none focus:ring-2 focus:ring-teal-500/50 resize-none overflow-hidden"
                        />
                        <div className="absolute right-2 bottom-2 flex items-center gap-2">
                            <AudioRecorder 
                                uploadEndpoint="/api/v1/ai-assessment/audio-to-text"
                                stopLabel="Enviar"
                                stopIcon={<Send size={14} />}
                                onTranscriptionComplete={(text) => {
                                    if (!text || !text.trim()) return;
                                    const blacklisted = ['amara.org', 'legendas pela comunidade', 'subtitles by the amara.org'];
                                    if (blacklisted.some(b => text.toLowerCase().includes(b))) {
                                        console.warn('Transcrição ignorada (artefato Whisper):', text);
                                        return;
                                    }
                                    handleSendMessage(text);
                                }}
                                onStart={() => setIsTyping(false)}
                            />
                            <button 
                                onClick={() => handleSendMessage()}
                                disabled={!inputValue.trim() || isTyping}
                                className="w-9 h-9 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white flex items-center justify-center transition-colors"
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* Auth Modal */}
            {(showAuthModal || !participant) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-xl">
                    <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-2xl shadow-2xl p-8 relative animate-in fade-in zoom-in duration-300">
                        {modalMode === 'edit' && participant && !isRegistered && (
                            <button 
                                onClick={() => setShowAuthModal(false)} 
                                className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-all z-50 border border-white/10 shadow-lg"
                                title="Fechar"
                            >
                                <i className="fa-solid fa-xmark text-lg"></i>
                            </button>
                        )}
                        {isRegistered ? (
                            <div className="text-center py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center mx-auto mb-6">
                                    <i className="fa-solid fa-paper-plane text-emerald-400 text-3xl animate-bounce"></i>
                                </div>
                                <h2 className="text-2xl font-bold text-white mb-4">Solicitação Enviada!</h2>
                                <p className="text-slate-300 mb-8 leading-relaxed">
                                    Enviamos um e-mail para <span className="text-teal-400 font-semibold">{formData.email}</span> com seu link de acesso exclusivo. 
                                    <br/><br/>
                                    Por favor, verifique sua caixa de entrada (e a pasta de spam) para iniciar sua avaliação.
                                </p>
                                <div className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-xl">
                                    <p className="text-teal-400 text-sm font-medium">
                                        <i className="fa-solid fa-circle-info mr-2"></i>
                                        O acesso ao chat será liberado através do link no seu e-mail.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className="text-center mb-6">
                                    <div className="mb-6 flex justify-center">
                                        <img 
                                            src="/assets/ai-assessment/logo-client.png" 
                                            alt="Logo" 
                                            className="h-16 w-auto object-contain"
                                            onError={(e) => {
                                                e.currentTarget.style.display = 'none';
                                                const container = e.currentTarget.parentElement;
                                                if (container) {
                                                    container.innerHTML = '<div class="w-16 h-16 rounded-full bg-teal-500/20 border-2 border-teal-500/50 flex items-center justify-center text-teal-400 font-bold text-2xl uppercase mx-auto">U</div>';
                                                }
                                            }}
                                        />
                                    </div>
                                    <h2 className="text-2xl font-bold text-white leading-tight">
                                        {modalMode === 'register' ? 'Acesso à Avaliação' : 'Seu Perfil'}
                                    </h2>
                                    <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                                        {modalMode === 'register' 
                                            ? 'Informe seus dados para receber o link de acesso e iniciar sua jornada.' 
                                            : 'Confirme ou atualize seus dados para continuarmos a avaliação.'}
                                    </p>
                                </div>

                                <form onSubmit={handleRegister} className="space-y-4">
                                    <input 
                                        type="text" placeholder="Nome Completo" required 
                                        value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-teal-500 outline-none"
                                    />
                                    <input 
                                        type="email" placeholder="E-mail Profissional" required 
                                        value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-teal-500 outline-none"
                                    />
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex-1">
                                            <input
                                                ref={phoneMaskRef}
                                                type="text"
                                                placeholder="Telefone"
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-teal-500 outline-none"
                                            />
                                        </div>
                                        <input 
                                            type="text" placeholder="Área" 
                                            value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})}
                                            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-teal-500 outline-none"
                                        />
                                    </div>
                                    <input 
                                        type="text" placeholder="Cargo Atual" 
                                        value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-teal-500 outline-none"
                                    />
                                    
                                    <button 
                                        type="submit" disabled={loading}
                                        className="w-full bg-teal-600 hover:bg-teal-500 text-white font-medium py-2.5 rounded-lg transition-all disabled:opacity-50"
                                    >
                                        {loading ? 'Processando...' : modalMode === 'register' ? 'Solicitar Acesso' : 'Salvar Alterações'}
                                    </button>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
