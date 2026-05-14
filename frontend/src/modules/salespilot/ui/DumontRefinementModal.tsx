import React, { useState } from 'react';
import { Button } from '../../../core/ui/Button';
import { Brain, RefreshCw, Check, X, Loader2 } from 'lucide-react';
import { salespilotApi } from '../api/salespilotApi';

interface DumontRefinementModalProps {
    isOpen: boolean;
    onClose: () => void;
    originalText: string;
    onAccept: (refinedText: string) => void;
}

export const DumontRefinementModal: React.FC<DumontRefinementModalProps> = ({ isOpen, onClose, originalText, onAccept }) => {
    const [guidance, setGuidance] = useState('');
    const [refinedText, setRefinedText] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleRefine = async () => {
        if (!guidance) return;
        setLoading(true);
        try {
            const res = await salespilotApi.refineMessage(originalText, guidance);
            setRefinedText(res.refined);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
            <div className="bg-white w-full max-w-2xl rounded-[2rem] p-8 shadow-2xl border border-white/20 animate-in fade-in zoom-in duration-200">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
                        <Brain className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-gray-900">Dumont Assistant</h2>
                        <p className="text-gray-500 text-sm font-medium">Refinando seu conteúdo com inteligência.</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 block">Texto Original</label>
                        <div className="p-4 bg-gray-50 rounded-2xl text-gray-600 text-sm border border-gray-100 italic">
                            "{originalText || '(Vazio)'}"
                        </div>
                    </div>

                    <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 block">O que você deseja ajustar?</label>
                        <textarea
                            value={guidance}
                            onChange={(e) => setGuidance(e.target.value)}
                            placeholder="Ex: Deixe mais formal, foque no ROI de 20%, ou simplifique o parágrafo..."
                            className="w-full bg-indigo-50/30 border border-indigo-100 rounded-2xl p-4 text-sm text-gray-900 focus:ring-4 focus:ring-indigo-100 transition-all outline-none min-h-[100px]"
                        />
                    </div>

                    {refinedText && (
                        <div className="p-5 bg-indigo-600 rounded-3xl text-white shadow-xl shadow-indigo-100 animate-in slide-in-from-bottom-2 duration-300">
                            <label className="text-[10px] font-black text-indigo-200 uppercase tracking-[0.2em] mb-2 block">Sugestão Dumont</label>
                            <p className="text-md font-medium leading-relaxed">{refinedText}</p>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 mt-8">
                    <Button variant="ghost" onClick={onClose} icon={<X className="w-4 h-4" />}>Cancelar</Button>
                    <Button 
                        variant="outline" 
                        onClick={handleRefine} 
                        disabled={loading || !guidance}
                        icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    >
                        {refinedText ? 'Revisar Novamente' : 'Refinar com IA'}
                    </Button>
                    {refinedText && (
                        <Button 
                            className="bg-green-600 hover:bg-green-700 text-white border-none"
                            onClick={() => onAccept(refinedText)} 
                            icon={<Check className="w-4 h-4" />}
                        >
                            Aceitar Mudança
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};
