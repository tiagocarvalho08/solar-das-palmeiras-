import React, { useState, useRef, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';
import ReactMarkdown from 'react-markdown';

type ChatMessage = { role: 'ai' | 'user'; content: string };

interface StrategicChatProps {
    isFixed?: boolean;
}

export const StrategicChat: React.FC<StrategicChatProps> = ({ isFixed = false }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { role: 'ai', content: 'Olá! Sou sua IA Estratégica. Analisei todos os dados do dashboard e estou pronta para te ajudar a entender os gargalos e prioridades. Como posso apoiar sua decisão agora?' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isMinimized, setIsMinimized] = useState(isFixed ? false : false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const scrollToBottom = () => {
            if (scrollRef.current) {
                scrollRef.current.scrollTo({
                    top: scrollRef.current.scrollHeight,
                    behavior: 'smooth'
                });
            }
        };
        
        // Pequeno delay para garantir que o conteúdo Markdown foi renderizado
        const timeout = setTimeout(scrollToBottom, 100);
        return () => clearTimeout(timeout);
    }, [messages, loading]);

    const handleSend = async () => {
        if (!input.trim() || loading) return;

        const userMsg: ChatMessage = { role: 'user', content: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const response = await aiAssessmentApi.sendStrategicChat(input);
            setMessages(prev => [...prev, { role: 'ai', content: response.answer }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'ai', content: 'Desculpe, tive um problema ao processar sua análise. Tente novamente em instantes.' }]);
        } finally {
            setLoading(false);
        }
    };

    if (!isFixed && isMinimized) {
        return (
            <button 
                onClick={() => setIsMinimized(false)}
                className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-full flex items-center justify-center shadow-2xl shadow-indigo-500/40 hover:scale-110 transition-all z-50 group animate-in zoom-in duration-300"
            >
                <i className="fa-solid fa-robot text-2xl text-white group-hover:rotate-12 transition-transform"></i>
                <div className="absolute top-0 right-0 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#020617] animate-pulse"></div>
            </button>
        );
    }

    return (
        <div className={`${isFixed ? 'relative w-full h-full' : 'fixed top-0 right-0 h-full w-full md:w-[400px] z-[60]'} bg-[#0f172a] border-l border-slate-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-500`}>
            {/* Header */}
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-[#0f172a]/80 backdrop-blur-md">
                <div>
                    <h3 className="text-lg font-bold font-outfit text-white">IA Consultiva Estratégica</h3>
                    <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest flex items-center gap-1.5 mt-1">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                        Frameworks McKinsey/Gartner Ativos
                    </p>
                </div>
                {!isFixed && (
                    <button 
                        onClick={() => setIsMinimized(true)} 
                        className="text-slate-500 hover:text-white transition-colors p-2"
                    >
                        <i className="fa-solid fa-xmark text-xl"></i>
                    </button>
                )}
            </div>

            {/* Messages Area */}
            <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-6 custom-scrollbar">
                {messages.map((m, idx) => (
                    <div key={idx} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs ${m.role === 'ai' ? 'bg-indigo-600' : 'bg-slate-700'}`}>
                            <i className={`fa-solid ${m.role === 'ai' ? 'fa-robot' : 'fa-user'} text-white`}></i>
                        </div>
                        <div className={`max-w-[85%] p-4 rounded-2xl text-[13px] leading-relaxed ${m.role === 'ai' ? 'bg-indigo-500/10 border border-indigo-500/20 text-white rounded-tl-none' : 'bg-slate-800 text-white rounded-tr-none'}`}>
                            <div className="prose prose-invert prose-sm max-w-none prose-p:text-white prose-li:text-white prose-strong:text-white">
                                <ReactMarkdown>
                                    {m.content}
                                </ReactMarkdown>
                            </div>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center flex-shrink-0 animate-pulse">
                            <i className="fa-solid fa-robot text-white text-xs"></i>
                        </div>
                        <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl rounded-tl-none flex gap-1">
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                            <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-slate-800 bg-slate-900/50">
                <div className="relative">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Como posso ajudar na sua decisão?" 
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl py-3 px-4 text-sm text-white focus:border-indigo-500 outline-none pr-12 transition-all placeholder:text-slate-600"
                    />
                    <button 
                        onClick={handleSend}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-500 hover:text-indigo-400 transition-colors"
                    >
                        <i className="fa-solid fa-paper-plane text-lg"></i>
                    </button>
                </div>
            </div>
        </div>
    );
};
