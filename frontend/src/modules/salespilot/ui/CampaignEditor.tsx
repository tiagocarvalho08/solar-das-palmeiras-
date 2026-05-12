import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { 
    Rocket, Brain, MessageSquare, Mail, Clock, 
    Save, Sparkles, Send, 
    User, ArrowLeft, Loader2 
} from 'lucide-react';
import { salespilotApi } from '../api/salespilotApi';
import { useParams } from 'react-router-dom';
import { DumontRefinementModal } from './DumontRefinementModal';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export const CampaignEditor: React.FC = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState<'briefing' | 'funnel'>('briefing');
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { role: 'assistant', content: 'Olá! Sou o Dumont. Vamos construir sua campanha de vendas. Qual o seu objetivo principal hoje?' }
    ]);
    const [isThinking, setIsThinking] = useState(false);
    const [isRefining, setIsRefining] = useState(false);
    const [selectedText, setSelectedText] = useState('');
    const [campaignTitle, setCampaignTitle] = useState('Nova Campanha');
    const [targetTags, setTargetTags] = useState<string>('');
    const [availableTags, setAvailableTags] = useState<string[]>([]);
    const [isAnalyzingLeads, setIsAnalyzingLeads] = useState(false);
    const [suggestedLeads, setSuggestedLeads] = useState<any[]>([]);
    const [steps, setSteps] = useState<any[]>([
        { id: 1, type: 'whatsapp', content: 'Olá [Nome], vi que você se interessou pelo Projeto Alpha. Gostaria de agendar uma breve call?', delay: 'Imediato' },
        { id: 2, type: 'wait', content: 'Aguardar 2 dias', delay: '48h' },
        { id: 3, type: 'email', content: 'Assunto: Novidades sobre o Projeto Alpha\n\nOlá [Nome], estou enviando alguns detalhes técnicos...', delay: 'D+2' },
        { id: 4, type: 'whatsapp', content: 'Oi [Nome], tudo bem? Conseguiu ver o e-mail que te enviei?', delay: 'D+3' }
    ]);
    
    const { id } = useParams();
    const chatEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isThinking]);

    useEffect(() => {
        const loadTags = async () => {
            try {
                const tags = await salespilotApi.getAllTags();
                setAvailableTags(tags);
            } catch (err) {
                console.error('Erro ao carregar tags:', err);
            }
        };

        const loadCampaign = async () => {
            if (!id) return;
            try {
                const camp = await salespilotApi.getCampaignById(id);
                if (!camp) {
                    console.warn('Campanha não encontrada');
                    return;
                }
                setCampaignTitle(camp.name || camp.title || 'Sem Título');
                setTargetTags(camp.targetTags || '');
                if (Array.isArray(camp.steps)) {
                    setSteps(camp.steps.map((s: any, idx: number) => ({
                        id: idx + 1,
                        type: s.channel?.toLowerCase() || s.type?.toLowerCase() || 'whatsapp',
                        content: s.contentTemplate || s.content,
                        delay: s.waitTime || s.delay
                    })));
                }
                setStep('funnel');
            } catch (err) {
                console.error('Erro ao carregar campanha:', err);
            }
        };

        loadTags();
        loadCampaign();
    }, [id]);

    const handleSend = async () => {
        if (!input.trim()) return;
        
        const userMsg = { role: 'user', content: input } as Message;
        const newMessages = [...messages, userMsg];
        setMessages(newMessages);
        setInput('');
        setIsThinking(true);

        try {
            const history = newMessages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
            const { reply } = await salespilotApi.chatWithDumont(history);
            
            setMessages([...newMessages, { 
                role: 'assistant', 
                content: reply 
            }]);
        } catch (err) {
            console.error('Erro no chat:', err);
            setMessages([...newMessages, { 
                role: 'assistant', 
                content: 'Ops, tive um probleminha. Pode repetir?' 
            }]);
        } finally {
            setIsThinking(false);
        }
    };

    const handleGenerate = async () => {
        setIsThinking(true);
        try {
            const briefing = messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
            const result = await salespilotApi.generateCampaign(briefing);
            
            // Transformar resposta da IA nos IDs que a UI usa
            const formattedSteps = result.steps.map((s: any, idx: number) => ({
                id: idx + 1,
                type: s.type.toUpperCase(),
                content: s.content,
                delay: s.delay
            }));
            
            setSteps(formattedSteps);
            setCampaignTitle(result.title || 'Campanha Estratégica');
            setTargetTags(result.targetTags || '');
            setStep('funnel');
        } catch (err) {
            console.error('Falha ao gerar régua:', err);
        } finally {
            setIsThinking(false);
        }
    };

    const handleActivate = async () => {
        setIsThinking(true);
        try {
            const res = await salespilotApi.saveCampaign({
                name: campaignTitle,
                targetTags: targetTags,
                briefing: messages.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n'),
                steps: steps.map(s => ({
                    type: s.type.toUpperCase(),
                    content: s.content,
                    delay: s.delay
                }))
            });
            
            // Iniciar análise de leads compatíveis
            setIsAnalyzingLeads(true);
            const suggestions = await salespilotApi.getSuggestedLeads(res.id);
            setSuggestedLeads(suggestions);
        } catch (err) {
            console.error('Erro ao ativar campanha:', err);
        } finally {
            setIsThinking(false);
            setIsAnalyzingLeads(false);
        }
    };

    const handleBulkEnroll = async () => {
        setIsThinking(true);
        try {
            for (const s of suggestedLeads) {
                await salespilotApi.enrollLead(s.leadId, s.campaignId);
            }
            navigate('/admin/salespilot/campaigns');
        } catch (err) {
            console.error('Erro na inscrição em massa:', err);
        } finally {
            setIsThinking(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500 pb-20">
            {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/admin/salespilot/campaigns')} className="w-12 h-12 bg-white rounded-2xl border border-gray-100 flex items-center justify-center text-gray-500 hover:text-blue-600 transition-all shadow-sm">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-3xl font-black text-[#0F172A] tracking-tighter">
                            {step === 'briefing' ? 'Construindo Campanha' : 'Editor de Régua IA'}
                        </h1>
                        <p className="text-gray-500 font-bold text-sm">IA-Assisted Sales Orchestration</p>
                    </div>
                </div>
                {step === 'funnel' && (
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={() => setStep('briefing')} className="rounded-xl font-bold border-2">Refinar Estratégia</Button>
                        <Button variant="primary" onClick={handleActivate} disabled={isThinking} className="bg-blue-600 rounded-xl font-black px-8 shadow-lg shadow-blue-500/20">
                            {isThinking ? 'Ativando...' : 'Ativar Campanha'}
                        </Button>
                    </div>
                )}
            </div>

            {step === 'briefing' ? (
                <div className="bg-white rounded-[3rem] border border-gray-100 shadow-2xl overflow-hidden flex flex-col h-[70vh]">
                    <div className="flex-1 overflow-y-auto p-10 space-y-8">
                        {messages.map((m, idx) => (
                            <div key={idx} className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                {m.role === 'assistant' && (
                                    <div className="w-10 h-10 bg-[#0F172A] rounded-xl flex items-center justify-center shrink-0">
                                        <Brain size={20} className="text-blue-400" />
                                    </div>
                                )}
                                <div className={`max-w-[80%] p-6 rounded-3xl font-medium text-lg ${
                                    m.role === 'user' 
                                    ? 'bg-blue-600 text-white rounded-tr-none shadow-xl shadow-blue-500/20' 
                                    : 'bg-gray-50 text-gray-800 rounded-tl-none border border-gray-100'
                                }`}>
                                    {m.content}
                                </div>
                                {m.role === 'user' && (
                                    <div className="w-10 h-10 bg-gray-200 rounded-xl flex items-center justify-center shrink-0">
                                        <User size={20} className="text-gray-500" />
                                    </div>
                                )}
                            </div>
                        ))}
                        {isThinking && (
                            <div className="flex gap-4 justify-start animate-pulse">
                                <div className="w-10 h-10 bg-[#0F172A] rounded-xl flex items-center justify-center">
                                    <Loader2 size={20} className="text-blue-400 animate-spin" />
                                </div>
                                <div className="bg-gray-50 p-6 rounded-3xl rounded-tl-none border border-gray-100">
                                    <p className="text-gray-400 font-black tracking-widest text-xs">DUMONT ESTÁ PENSANDO...</p>
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    <div className="p-8 bg-gray-50 border-t border-gray-100">
                        <div className="flex gap-4 items-center relative">
                            <textarea 
                                className="flex-1 p-6 bg-white rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold shadow-sm transition-all pr-40 resize-none min-h-[80px] text-[#0F172A] placeholder:text-gray-400"
                                placeholder="Fale com o Dumont sobre sua campanha..."
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSend();
                                    }
                                }}
                            />
                            <div className="absolute right-3 flex gap-2">
                                <button 
                                    onClick={handleSend}
                                    className="bg-[#0F172A] hover:bg-black text-white p-4 rounded-xl transition-all active:scale-95"
                                >
                                    <Send size={20} />
                                </button>
                                {messages.length > 2 && (
                                    <button 
                                        onClick={handleGenerate}
                                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-4 rounded-xl font-black flex items-center gap-2 shadow-lg shadow-blue-500/20 animate-bounce"
                                    >
                                        <Rocket size={20} />
                                        GERAR RÉGUA
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="bg-blue-600 rounded-[2.5rem] p-10 text-white flex justify-between items-center shadow-xl shadow-blue-500/20">
                        <div className="flex items-center gap-6">
                            <div className="w-16 h-16 bg-white/20 rounded-3xl flex items-center justify-center backdrop-blur-md border border-white/30">
                                <Sparkles className="text-white" size={32} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black uppercase tracking-tight">Régua de Alta Conversão</h2>
                                <p className="text-blue-100 font-bold text-lg">Personalizada com base no briefing do seu chat.</p>
                            </div>
                        </div>

                        <div className="bg-white/10 p-6 rounded-3xl border border-white/20 backdrop-blur-sm">
                            <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 mb-3">Segmentação por Tags</p>
                            <div className="flex flex-wrap gap-2 mb-4">
                                {(targetTags ? targetTags.split(',') : []).map((tag, idx) => (
                                    <span key={idx} className="bg-white text-blue-600 px-3 py-1 rounded-lg font-black text-xs flex items-center gap-2">
                                        {tag.trim()}
                                        <button onClick={() => setTargetTags(targetTags.split(',').filter(t => t.trim() !== tag.trim()).join(','))} className="hover:text-red-500">×</button>
                                    </span>
                                ))}
                                <input 
                                    className="bg-transparent border-b border-white/30 outline-none text-white font-bold text-sm placeholder:text-blue-200 px-2"
                                    placeholder="Adicionar tag..."
                                    onKeyPress={(e) => {
                                        if (e.key === 'Enter') {
                                            const val = (e.target as HTMLInputElement).value;
                                            setTargetTags(targetTags ? `${targetTags}, ${val}` : val);
                                            (e.target as HTMLInputElement).value = '';
                                        }
                                    }}
                                />
                            </div>
                            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                {availableTags.map(tag => (
                                    <button 
                                        key={tag} 
                                        onClick={() => setTargetTags(targetTags ? `${targetTags}, ${tag}` : tag)}
                                        className="whitespace-nowrap px-3 py-1 bg-white/5 hover:bg-white/20 rounded-lg text-[10px] font-black text-white/70 transition-all"
                                    >
                                        + {tag}
                                    </button>
                                ))}
                                <button 
                                    onClick={() => setTargetTags('todos')}
                                    className="whitespace-nowrap px-3 py-1 bg-white/20 rounded-lg text-[10px] font-black text-white"
                                >
                                    Todos os Leads
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6 relative mt-12">
                        <div className="absolute left-[39px] top-10 bottom-10 w-1 bg-gray-100 -z-10" />

                        {steps.map((s, idx) => (
                            <div key={s.id} className="flex gap-8 items-start animate-in fade-in slide-in-from-left duration-500" style={{ animationDelay: `${idx * 150}ms` }}>
                                <div className="w-20 h-20 bg-white rounded-2xl border-4 border-gray-50 shadow-md flex flex-col items-center justify-center shrink-0 group hover:scale-110 transition-transform">
                                    <span className="text-[10px] font-black text-gray-400 uppercase">{s.delay}</span>
                                    {s.type === 'whatsapp' && <MessageSquare className="text-green-500 mt-1" size={28} />}
                                    {s.type === 'email' && <Mail className="text-blue-500 mt-1" size={28} />}
                                    {s.type === 'wait' && <Clock className="text-orange-500 mt-1" size={28} />}
                                </div>

                                <div className="flex-1 bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-gray-200/30 p-8 group relative overflow-hidden hover:border-blue-200 transition-all">
                                    <div className="flex justify-between items-start mb-4">
                                        <Badge variant={s.type === 'whatsapp' ? 'success' : s.type === 'email' ? 'info' : 'warning'}>
                                            {s.type.toUpperCase()}
                                        </Badge>
                                        <div className="flex gap-2">
                                            <button className="text-gray-300 hover:text-blue-600 transition-colors p-2"><Save size={20} /></button>
                                        </div>
                                    </div>
                                    <textarea 
                                        className="w-full bg-transparent border-none focus:ring-0 p-0 text-gray-800 font-bold text-lg resize-none overflow-hidden"
                                        rows={s.type === 'wait' ? 1 : 4}
                                        value={s.content}
                                        onChange={(e) => {
                                            const newSteps = [...steps];
                                            newSteps[idx].content = e.target.value;
                                            setSteps(newSteps);
                                        }}
                                    />
                                    {s.type !== 'wait' && (
                                        <button 
                                            onClick={() => {
                                                setSelectedText(s.content);
                                                setIsRefining(true);
                                            }}
                                            className="absolute bottom-6 right-8 text-xs font-black text-purple-600 hover:text-purple-700 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-purple-50 px-4 py-2 rounded-xl"
                                        >
                                            <Brain size={14} />
                                            DUMONT REVISAR
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {suggestedLeads.length > 0 && (
                        <div className="mt-12 bg-blue-50 rounded-[3rem] p-10 border border-blue-100 animate-in zoom-in-95 duration-500 shadow-2xl shadow-blue-500/10">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm">
                                    <Sparkles className="text-blue-600" size={28} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black text-[#0F172A] tracking-tight">Dumont encontrou {suggestedLeads.length} leads ideais!</h3>
                                    <p className="text-gray-500 font-bold">Estes contatos possuem alta afinidade com sua nova estratégia.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                                {suggestedLeads.slice(0, 4).map((s, idx) => (
                                    <div key={idx} className="bg-white p-6 rounded-3xl border border-blue-50 shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-[10px] font-black text-gray-500">L</div>
                                            <p className="font-black text-[#0F172A]">Match Estratégico</p>
                                        </div>
                                        <p className="text-sm text-gray-600 font-medium italic leading-relaxed">"{s.reason}"</p>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center justify-between p-6 bg-white/50 rounded-3xl border border-blue-100">
                                <div className="flex gap-4">
                                    <Button 
                                        onClick={handleBulkEnroll} 
                                        disabled={isThinking}
                                        className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 py-5 rounded-2xl shadow-xl shadow-blue-200 text-lg"
                                    >
                                        {isThinking ? 'Inscrevendo...' : 'INSCREVER TODOS AGORA'}
                                    </Button>
                                    <Button 
                                        variant="ghost" 
                                        onClick={() => navigate('/admin/salespilot/campaigns')}
                                        className="font-bold text-gray-400 hover:text-gray-600 px-8"
                                    >
                                        Deixar para depois
                                    </Button>
                                </div>
                                <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest hidden md:block">Processamento IA Instantâneo</p>
                            </div>
                        </div>
                    )}

                    {isAnalyzingLeads && (
                        <div className="mt-12 bg-gray-50 rounded-[3rem] p-20 border-2 border-dashed border-gray-200 flex flex-col items-center text-center">
                            <Loader2 className="text-blue-600 animate-spin mb-6" size={48} />
                            <h3 className="text-2xl font-black text-[#0F172A] tracking-tighter uppercase mb-2">Analisando sua base de leads...</h3>
                            <p className="text-gray-500 font-bold max-w-sm">O Dumont está comparando sua nova estratégia com o perfil de cada lead para encontrar os melhores matches.</p>
                        </div>
                    )}
                </div>
            )}

            <DumontRefinementModal 
                isOpen={isRefining}
                onClose={() => setIsRefining(false)}
                originalText={selectedText}
                onAccept={(refined) => {
                    // Atualiza o passo selecionado com o texto refinado
                    const newSteps = [...steps];
                    const idx = newSteps.findIndex(s => s.content === selectedText);
                    if (idx !== -1) {
                        newSteps[idx].content = refined;
                        setSteps(newSteps);
                    }
                    setIsRefining(false);
                }}
            />
        </div>
    );
};
