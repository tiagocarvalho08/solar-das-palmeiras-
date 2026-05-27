import React, { useState, useRef, useEffect } from 'react';
import { Send, RefreshCw, CheckCircle2, Circle, AlertCircle, Paperclip, X, Image as ImageIcon, File as FileIcon, UploadCloud } from 'lucide-react';
import type { Workflow } from '../types';
import { clsx } from 'clsx';
import { DumontService } from '../services/DumontService';
import { AudioRecorder } from '../../../core/ui';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface DumontChatProps {
    workflow: Workflow;
    onPreview: (type: 'md' | 'html', content: string) => void;
    onWorkflowUpdated?: (wf: Workflow) => void;
}

const DumontChat: React.FC<DumontChatProps> = ({ workflow, onPreview, onWorkflowUpdated }) => {
    const [inputValue, setInputValue] = useState('');
    const [sending, setSending] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedFiles, setSelectedFiles] = useState<{file: File, url: string}[]>([]);
    const [isDragging, setIsDragging] = useState(false);

    const messages = workflow.messages || [];
    const stepExecutions = workflow.step_executions || [];
    const hasPendingStep = stepExecutions.some(e => e.status === 'PENDING');
    const hasSuspendedStep = stepExecutions.some(e => e.status === 'SUSPENDED');
    const activeStepTitle = stepExecutions.find(e => e.status === 'RUNNING' || e.status === 'PENDING' || e.status === 'SUSPENDED')?.step?.title;

    // Auto-scroll para o final das mensagens
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, workflow.status]);

    // Polling de Status enquanto estiver RUNNING
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        
        if (workflow.status === 'RUNNING') {
            interval = setInterval(async () => {
                try {
                    const updatedWf = await DumontService.getWorkflow(workflow.id);
                    if (updatedWf.status !== workflow.status || (updatedWf.messages || []).length !== messages.length) {
                        onWorkflowUpdated?.(updatedWf);
                    }
                } catch (error) {
                    console.error('Polling error', error);
                }
            }, 3000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [workflow.id, workflow.status, messages.length, onWorkflowUpdated]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        // Evita piscar se o mouse for para um elemento filho
        if (e.currentTarget.contains(e.relatedTarget as Node)) return;
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files);
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        const items = e.clipboardData.items;
        const files: File[] = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].kind === 'file') {
                const file = items[i].getAsFile();
                if (file) files.push(file);
            }
        }
        if (files.length > 0) {
            handleFileSelect(files);
            e.preventDefault();
        }
    };

    const handleFileSelect = (newFiles: FileList | File[]) => {
        const imageFiles = Array.from(newFiles).filter(f => f.type.startsWith('image/'));
        if (imageFiles.length === 0) return; // Ignora se não for imagem
        
        setSelectedFiles(prev => {
            const availableSlots = 5 - prev.length;
            if (availableSlots <= 0) return prev;
            
            const filesToAdd = imageFiles.slice(0, availableSlots);
            const newEntries = filesToAdd.map(f => ({
                file: f,
                url: URL.createObjectURL(f)
            }));
            
            return [...prev, ...newEntries];
        });
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleRemoveFile = (index: number) => {
        setSelectedFiles(prev => {
            const newFiles = [...prev];
            URL.revokeObjectURL(newFiles[index].url);
            newFiles.splice(index, 1);
            return newFiles;
        });
    };

    const clearFiles = () => {
        selectedFiles.forEach(f => URL.revokeObjectURL(f.url));
        setSelectedFiles([]);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSend = async (textOverride?: string) => {
        const text = typeof textOverride === 'string' ? textOverride : inputValue;
        if ((!text.trim() && selectedFiles.length === 0) || sending) return;
        
        // Guardar estado local antes de limpar
        const filesToSend = selectedFiles.map(f => f.file);
        
        setSending(true);
        setInputValue('');
        clearFiles();

        try {
            await DumontService.sendMessage(workflow.id, text.trim(), filesToSend);
            // Refresh workflow immediately
            const updated = await DumontService.getWorkflow(workflow.id);
            onWorkflowUpdated?.(updated);
        } catch (error) {
            console.error('Failed to send message', error);
            // Em caso de erro, ideal seria voltar o texto/anexos, mas no momento só logamos.
        } finally {
            setSending(false);
        }
    };

    const handleViewPrototype = (content: string) => {
        const fullHtml = `
            <!DOCTYPE html>
            <html lang="pt-br">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Dumont AI - Protótipo</title>
                <style>
                    body { margin: 0; padding: 0; font-family: sans-serif; background: #fff; }
                </style>
            </head>
            <body>${content}</body>
            </html>
        `;
        const blob = new Blob([fullHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    };

    const handleSelectOption = async (option: string) => {
        if (sending) return;
        setSending(true);
        try {
            await DumontService.sendMessage(workflow.id, option);
            const updated = await DumontService.getWorkflow(workflow.id);
            onWorkflowUpdated?.(updated);
        } catch (error) {
            console.error('Failed to select option', error);
        } finally {
            setSending(false);
        }
    };

    const renderMessageContent = (content: string, type?: string, metadata?: any) => {
        if (type === 'plan' || type === 'prototype') return null;

        let processedContent = content;
        if (type === 'question') {
            processedContent = content.split('\n').filter(l => !l.trim().startsWith('#')).join('\n').trim();
        }

        return (
            <div className="font-medium chat-markdown-content" style={{ color: '#ffffff' }}>
                {metadata?.attachments && metadata.attachments.length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                        {metadata.attachments.map((att: any, idx: number) => (
                            <img key={idx} src={att.data} alt="anexo" className="max-w-[150px] max-h-40 rounded-lg object-cover border border-white/20" />
                        ))}
                    </div>
                )}
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {processedContent}
                </ReactMarkdown>
            </div>
        );
    };

    return (
        <div 
            className="dumont-chat-root flex flex-col h-full bg-transparent relative"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {isDragging && (
                <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center border-2 border-indigo-500 border-dashed rounded-xl m-2 pointer-events-none transition-all">
                    <UploadCloud size={64} className="text-indigo-500 mb-4 animate-bounce" />
                    <p className="text-xl font-semibold text-indigo-400">Solte o arquivo para anexar</p>
                </div>
            )}
            {/* Área de Mensagens */}
            <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 flex flex-col gap-6 custom-scrollbar"
            >
                {messages.length === 0 && (
                    <div className="flex-1 flex items-center justify-center opacity-20 italic text-sm">
                        Inicie uma conversa para ver o histórico...
                    </div>
                )}

                {messages.filter(m => m.content !== 'Aguardando definição manual do conteúdo deste step.').map((msg) => (
                    <div 
                        key={msg.id}
                        className={clsx(
                            "group flex flex-col max-w-[85%] animate-in fade-in slide-in-from-bottom-2 duration-300",
                            msg.sender === 'user' ? "self-end items-end" : "self-start items-start"
                        )}
                    >
                        <div 
                            className={clsx(
                                "px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-lg transition-all duration-300",
                                msg.sender === 'user' 
                                    ? "bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-tr-none border border-white/10" 
                                    : "bg-white/10 border border-white/20 rounded-tl-none backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.4)]"
                            )}
                            style={{ color: '#ffffff' }}
                        >
                            {/* Plano e Protótipo: exibir APENAS o botão, sem conteúdo */}
                            {msg.metadata?.type === 'plan' ? (
                                <button 
                                    onClick={() => onPreview('md', msg.content)}
                                    className="w-full py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs font-bold transition-all flex items-center justify-center gap-2"
                                >
                                    <CheckCircle2 size={14} /> Ver Plano de Atendimento
                                </button>
                            ) : msg.metadata?.type === 'prototype' ? (
                                <button 
                                    onClick={() => handleViewPrototype(msg.content)}
                                    className="w-full py-2.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg text-purple-400 text-xs font-bold transition-all flex items-center justify-center gap-2"
                                >
                                    <RefreshCw size={14} /> Abrir Protótipo no Navegador
                                </button>
                            ) : msg.metadata?.type === 'link' ? (
                                <a 
                                    href={msg.content}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-2.5 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30 rounded-lg text-indigo-400 text-xs font-bold transition-all flex items-center justify-center gap-2 decoration-none"
                                >
                                    <RefreshCw size={14} className="rotate-45" /> Acessar Link Externo
                                </a>
                            ) : (
                                <>
                                    {renderMessageContent(msg.content, msg.metadata?.type, msg.metadata)}

                                    {msg.metadata?.type === 'question' && (() => {
                                        const msgIndex = messages.indexOf(msg);
                                        const hasBeenAnswered = msgIndex < messages.length - 1;
                                        return (
                                            <div className="mt-3 pt-3 border-t border-white/10">
                                                <div className="flex items-center gap-2 text-amber-400 text-[10px] font-bold uppercase tracking-widest mb-3">
                                                    <AlertCircle size={12} /> {hasBeenAnswered ? 'Respondido' : 'Selecione uma opção'}
                                                </div>
                                                <div className="grid grid-cols-1 gap-2">
                                                    {msg.content.split('\n').filter(l => l.trim().startsWith('#')).map((item, i) => {
                                                        const text = item.replace(/^#+\s*/, '').trim();
                                                        return (
                                                            <button 
                                                                key={i} 
                                                                onClick={() => handleSelectOption(text)}
                                                                disabled={sending || hasBeenAnswered}
                                                                className={clsx(
                                                                    "flex items-center gap-2 px-3 py-2 rounded-lg border text-xs transition-all text-left group/opt",
                                                                    hasBeenAnswered 
                                                                        ? "bg-white/5 border-white/10 text-white/30 cursor-not-allowed"
                                                                        : "bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20 text-amber-300"
                                                                )}
                                                            >
                                                                <Circle size={8} className={hasBeenAnswered ? "fill-white/20" : "fill-amber-500 group-hover/opt:scale-125 transition-transform"} /> 
                                                                <span className="flex-1">{text}</span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </>
                            )}
                        </div>
                        <span className="text-[9px] text-white/40 mt-1 font-medium uppercase tracking-tighter opacity-0 group-hover:opacity-100 transition-opacity">
                            {msg.sender === 'user' ? 'Você' : 'Dumont' } • {new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>
                ))}

                {workflow.status === 'CANCELLED' && (
                    <div className="self-center bg-rose-500/5 border border-rose-500/20 rounded-xl px-4 py-2 flex items-center gap-2 text-rose-400 text-[10px] uppercase font-bold tracking-widest">
                        <AlertCircle size={14} />
                        Processo Interrompido pelo Usuário
                    </div>
                )}

                {/* Indicador de "Pensando" / Execução - Esconde se estiver apenas aguardando o usuário (SUSPENDED) */}
                {((workflow.status === 'RUNNING' || hasPendingStep) && !hasSuspendedStep) && (
                    <div className="self-start flex items-center gap-3 px-4 py-3 bg-white/5 border border-white/10 rounded-2xl rounded-tl-none backdrop-blur-md animate-in fade-in slide-in-from-left-2 duration-500">
                        <RefreshCw size={16} className="text-indigo-400 animate-spin" />
                        <span className="text-sm font-medium italic text-white/60 animate-pulse">
                            {activeStepTitle || (hasPendingStep ? 'Aguardando intervenção...' : 'Orquestrando passos...')}
                        </span>
                    </div>
                )}
            </div>

            <div className="p-4 border-t border-white/5 bg-black/20 backdrop-blur-md relative z-10 flex flex-col gap-3">
                {selectedFiles.length > 0 && (
                    <div className="flex items-center gap-3 px-3 py-2 bg-white/5 border border-white/10 rounded-xl w-fit flex-wrap">
                        {selectedFiles.map((item, idx) => (
                            <div key={idx} className="relative group/att rounded-md border border-white/20 overflow-hidden w-12 h-12">
                                <img src={item.url} alt="preview" className="w-full h-full object-cover" />
                                <button 
                                    onClick={() => handleRemoveFile(idx)} 
                                    className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover/att:opacity-100 transition-opacity text-white"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        ))}
                        {selectedFiles.length < 5 && (
                            <span className="text-[10px] text-white/40 ml-2 uppercase tracking-widest">{selectedFiles.length}/5 imagens permitidas</span>
                        )}
                    </div>
                )}
                <div className="flex gap-3 items-start">
                    <div className="flex-1 relative group flex bg-white/5 border border-white/10 rounded-2xl transition-all focus-within:border-indigo-500/50">
                        <button 
                            className="p-3 text-white/40 hover:text-white transition-colors flex items-center justify-center"
                            onClick={() => fileInputRef.current?.click()}
                            title="Anexar imagens"
                            disabled={selectedFiles.length >= 5}
                            style={{ opacity: selectedFiles.length >= 5 ? 0.3 : 1 }}
                        >
                            <Paperclip size={18} />
                        </button>
                        <input 
                            type="file" 
                            multiple
                            accept="image/*"
                            className="hidden" 
                            ref={fileInputRef} 
                            onChange={(e) => e.target.files && handleFileSelect(e.target.files)} 
                        />
                        <textarea 
                            rows={1}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            onPaste={handlePaste}
                            placeholder={((workflow.status === 'RUNNING' && !hasSuspendedStep) || hasPendingStep) ? "Aguarde a conclusão..." : "Responda ou cole um arquivo..."}
                            disabled={sending || (workflow.status === 'RUNNING' && !hasSuspendedStep) || hasPendingStep}
                            className="w-full bg-transparent px-2 py-3.5 pr-4 text-sm text-white focus:outline-none resize-none custom-scrollbar min-h-[52px] max-h-[150px] placeholder:text-white/20 disabled:opacity-50"
                        />
                    </div>
                    <div className="flex gap-2 items-center mt-[6px]">
                        <AudioRecorder 
                            uploadEndpoint="/api/v1/ai-assessment/audio-to-text"
                            stopLabel="Enviar"
                            stopIcon={<Send size={14} />}
                            theme="dark"
                            onTranscriptionComplete={(text) => {
                                if (!text || !text.trim()) return;
                                const blacklisted = ['amara.org', 'legendas pela comunidade', 'subtitles by the amara.org'];
                                if (blacklisted.some(b => text.toLowerCase().includes(b))) {
                                    console.warn('Transcrição ignorada (artefato Whisper):', text);
                                    return;
                                }
                                handleSend(text);
                            }}
                        />
                        <button 
                            onClick={() => handleSend()}
                            disabled={(!inputValue.trim() && selectedFiles.length === 0) || sending || (workflow.status === 'RUNNING' && !hasSuspendedStep) || hasPendingStep}
                            className={clsx(
                                "p-2.5 rounded-xl transition-all shadow-lg flex items-center justify-center",
                                (inputValue.trim() || selectedFiles.length > 0) && !sending && !((workflow.status === 'RUNNING' && !hasSuspendedStep) || hasPendingStep)
                                    ? "bg-gradient-to-br from-indigo-500 to-purple-600 text-white hover:scale-105" 
                                    : "bg-white/5 text-white/10 cursor-not-allowed"
                            )}
                        >
                            {sending ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
                        </button>
                    </div>
                </div>
                <p className="text-[9px] text-center text-white/40 mt-3 uppercase tracking-widest font-medium">
                   {workflow.status === 'RUNNING' && !hasPendingStep && !hasSuspendedStep ? 'Aguarder a conclusão do orquestrador...' : 'Pressione Enter para enviar • Shift + Enter para nova linha'}
                </p>
            </div>


            <style>{`
                .animate-spin-slow {
                    animation: spin 3s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                /* Override global: forçar cor branca em todo o chat */
                .dumont-chat-root,
                .dumont-chat-root * {
                    color: #ffffff !important;
                }
                .dumont-chat-root textarea::placeholder {
                    color: rgba(255, 255, 255, 0.25) !important;
                }
                .dumont-chat-root textarea {
                    color: #ffffff !important;
                }
                /* Preservar cores especiais dos botões e badges */
                .dumont-chat-root .text-emerald-400 { color: #34d399 !important; }
                .dumont-chat-root .text-amber-400 { color: #fbbf24 !important; }
                .dumont-chat-root .text-rose-400 { color: #fb7185 !important; }
                .dumont-chat-root .text-indigo-400 { color: #818cf8 !important; }
                .dumont-chat-root .text-indigo-300 { color: #a5b4fc !important; }
                .dumont-chat-root .text-purple-400 { color: #c084fc !important; }
                .dumont-chat-root .text-white\/10 { color: rgba(255,255,255,0.1) !important; }
                .dumont-chat-root .cursor-not-allowed { color: rgba(255,255,255,0.1) !important; }

                /* Formatacao Markdown no chat */
                .chat-markdown-content strong { font-weight: 800; color: #e0e7ff !important; }
                .chat-markdown-content p { margin-bottom: 0.5rem; }
                .chat-markdown-content p:last-child { margin-bottom: 0; }
                .chat-markdown-content ul { list-style-type: disc; margin-left: 1rem; margin-bottom: 0.5rem; }
                .chat-markdown-content ol { list-style-type: decimal; margin-left: 1rem; margin-bottom: 0.5rem; }
            `}</style>
        </div>
    );
};

export default DumontChat;
