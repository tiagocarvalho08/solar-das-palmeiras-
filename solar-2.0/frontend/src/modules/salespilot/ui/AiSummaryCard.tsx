import React, { useState } from 'react';
import { Sparkles, Brain, Edit3, Check, X, RefreshCw } from 'lucide-react';
import { Button } from '../../../core/ui/Button';
import { salespilotApi } from '../api/salespilotApi';

interface AiSummaryCardProps {
    leadId: string;
    initialSummary: string;
}

export const AiSummaryCard: React.FC<AiSummaryCardProps> = ({ leadId, initialSummary }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [summary, setSummary] = useState(initialSummary || 'Nenhum resumo estratégico disponível ainda. Use o Copilot para processar atas ou adicione notas.');
    const [tempSummary, setTempSummary] = useState(summary);
    const [isSaving, setIsSaving] = useState(false);
    const [isSummarizing, setIsSummarizing] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await salespilotApi.saveManualSummary(leadId, tempSummary);
            setSummary(tempSummary);
            setIsEditing(false);
        } catch (err) {
            console.error('Erro ao salvar resumo:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleAIGenerate = async () => {
        setIsSummarizing(true);
        try {
            const res = await salespilotApi.summarizeLead(leadId);
            setSummary(res.summary);
            setTempSummary(res.summary);
        } catch (err) {
            console.error('Erro ao gerar resumo via IA:', err);
        } finally {
            setIsSummarizing(false);
        }
    };

    return (
        <div className="bg-white/80 backdrop-blur-xl rounded-[2.5rem] p-8 border border-white/50 shadow-[0_20px_50px_rgba(0,0,0,0.04)] relative overflow-hidden group transition-all hover:shadow-[0_20px_60px_rgba(59,130,246,0.1)]">
            {/* Selo IA Premium */}
            <div className="absolute top-0 right-0 bg-gradient-to-l from-blue-600 to-indigo-600 text-white text-[9px] font-black px-6 py-2 rounded-bl-2xl shadow-xl flex items-center gap-2 tracking-widest animate-in slide-in-from-right duration-500">
                <Sparkles size={11} className="animate-pulse" />
                BRIEFING ESTRATÉGICO IA
            </div>

            <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center text-blue-600 shadow-inner group-hover:scale-110 transition-transform">
                        <Brain size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-[#0F172A] tracking-tight">RESUMO ESTRATÉGICO</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Análise em Tempo Real</p>
                    </div>
                </div>
                
                <div className="flex gap-2">
                    {!isEditing && (
                        <>
                            <button 
                                onClick={handleAIGenerate}
                                disabled={isSummarizing}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-all disabled:opacity-50"
                                title="Atualizar via IA (Sincronização Delta)"
                            >
                                <RefreshCw size={18} className={isSummarizing ? 'animate-spin' : ''} />
                            </button>
                            <button 
                                onClick={() => {
                                    setTempSummary(summary);
                                    setIsEditing(true);
                                }}
                                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                            >
                                <Edit3 size={18} />
                            </button>
                        </>
                    )}
                </div>
            </div>

            {isEditing ? (
                <div className="space-y-4 animate-in fade-in zoom-in-95 duration-200">
                    <textarea 
                        value={tempSummary}
                        onChange={(e) => setTempSummary(e.target.value)}
                        className="w-full bg-blue-50/30 border-2 border-blue-100 focus:border-blue-500 rounded-2xl p-6 text-sm text-gray-700 leading-relaxed outline-none transition-all h-40 font-medium"
                        placeholder="Edite o resumo estratégico do lead..."
                    />
                    <div className="flex justify-end gap-2">
                        <Button 
                            variant="ghost" 
                            onClick={() => setIsEditing(false)}
                            className="text-gray-500 font-bold px-4 h-10"
                        >
                            <X size={16} className="mr-2" /> Cancelar
                        </Button>
                        <Button 
                            onClick={handleSave}
                            disabled={isSaving}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-black px-6 h-10 shadow-lg shadow-blue-500/20"
                        >
                            <Check size={16} className="mr-2" /> {isSaving ? 'Salvando...' : 'Salvar Resumo'}
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="relative group/edit">
                    <textarea
                        value={summary}
                        onChange={(e) => setSummary(e.target.value)}
                        readOnly={!isEditing}
                        placeholder="Aguardando dados para gerar briefing estratégico..."
                        className={`w-full min-h-[200px] p-8 rounded-[2rem] text-sm leading-relaxed transition-all duration-500 outline-none
                            ${isEditing 
                                ? 'bg-white border-2 border-blue-500 shadow-2xl shadow-blue-500/10 text-gray-900 ring-4 ring-blue-500/5' 
                                : 'bg-gray-50/50 border border-gray-100 text-gray-600 cursor-default'}`}
                    />
                    {!isEditing && summary && (
                        <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent pointer-events-none rounded-[2rem]" />
                    )}
                </div>
            )}
            
            <div className="mt-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                        {[1,2,3].map(i => (
                            <div key={i} className="w-6 h-6 rounded-full border-2 border-white bg-blue-100 flex items-center justify-center">
                                <Sparkles size={10} className="text-blue-600" />
                            </div>
                        ))}
                    </div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Sincronizado com Dumont AI</span>
                </div>
                
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
                    Atualizado em {new Date().toLocaleDateString('pt-BR')}
                </p>
            </div>
        </div>
    );
};
