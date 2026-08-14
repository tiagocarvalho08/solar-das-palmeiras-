import React, { useState } from 'react';
import { MarkdownViewer, RenderHtml } from '../../../core/ui';
import { FileText, Code, RefreshCw, Copy, Check } from 'lucide-react';

interface DeliverablePreviewProps {
    type: 'md' | 'html';
    content: string;
}

const DeliverablePreview: React.FC<DeliverablePreviewProps> = ({ type, content }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Falha ao copiar plano: ', err);
        }
    };
    return (
        <div className="w-full bg-white/[0.02] border border-white/5 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-sm animate-in fade-in zoom-in-95 duration-700">
            {/* Toolbar interna do preview */}
            <div className="px-6 py-4 border-b border-white/5 bg-white/[0.03] flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {type === 'md' ? (
                        <FileText size={16} className="text-indigo-400" />
                    ) : (
                        <Code size={16} className="text-purple-400" />
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                        {type === 'md' ? 'Documento Markdown' : 'Protótipo Interativo'}
                    </span>
                </div>
                <div className="flex items-center gap-4">
                    {type === 'md' && (
                        <button 
                            onClick={handleCopy}
                            className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5"
                        >
                            {copied ? (
                                <>
                                    <Check size={12} className="text-emerald-400 animate-bounce" /> <span className="text-emerald-400 font-bold">Copiado!</span>
                                </>
                            ) : (
                                <>
                                    <Copy size={12} /> Copiar Plano
                                </>
                            )}
                        </button>
                    )}
                    {type === 'html' && (
                        <button 
                            onClick={() => {
                                const fullHtml = `<!DOCTYPE html><html lang="pt-br"><head><meta charset="UTF-8"><title>Dumont AI - Protótipo</title><style>body { margin: 0; padding: 0; }</style></head><body>${content}</body></html>`;
                                const blob = new Blob([fullHtml], { type: 'text/html' });
                                const url = URL.createObjectURL(blob);
                                window.open(url, '_blank');
                            }}
                            className="text-[10px] font-bold uppercase tracking-widest text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1.5"
                        >
                            <RefreshCw size={12} /> Abrir no Navegador
                        </button>
                    )}
                    <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-white/5" />
                        <div className="w-2.5 h-2.5 rounded-full bg-white/5" />
                        <div className="w-2.5 h-2.5 rounded-full bg-white/5" />
                    </div>
                </div>
            </div>

            <div className="p-8 prose prose-invert max-w-none prose-pre:bg-black/40 prose-pre:border prose-pre:border-white/5 text-white">
                <style>{`
                    .prose * { color: #ffffff !important; }
                    .prose h1, .prose h2, .prose h3, .prose h4 { color: #ffffff !important; font-weight: 700; }
                    .prose p, .prose li { color: rgba(255,255,255,0.9) !important; }
                    .prose strong { color: #ffffff !important; font-weight: 700; }
                `}</style>
                {type === 'md' ? (
                    <MarkdownViewer content={content} />
                ) : (
                    <RenderHtml html={content} />
                )}
            </div>
        </div>
    );
};

export default DeliverablePreview;
