import React from 'react';

interface OpportunityModalProps {
    isOpen: boolean;
    opportunity: any;
    onClose: () => void;
}

export const OpportunityModal: React.FC<OpportunityModalProps> = ({ isOpen, opportunity, onClose }) => {
    if (!isOpen || !opportunity) return null;

    return (
        <div 
            className="fixed inset-0 bg-[#020617]/90 backdrop-blur-md flex items-center justify-center z-[100] animate-in fade-in duration-300"
            onClick={onClose}
        >
            <div 
                className="bg-[#0f172a] border border-slate-800 rounded-[28px] w-[95%] max-w-[600px] p-8 relative shadow-2xl animate-in zoom-in-95 duration-300"
                onClick={e => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors">
                    <i className="fa-solid fa-xmark text-2xl"></i>
                </button>

                <div className="p-6 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl mb-8">
                    <h4 className="text-2xl font-bold text-white mb-1 font-outfit">{opportunity.title}</h4>
                    <p className="text-indigo-400 text-[10px] font-bold uppercase tracking-widest italic flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                        Responsável: Área de {opportunity.area}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">ROI Estimado</span>
                        <span className="text-2xl font-bold text-emerald-400 font-outfit">
                            {(opportunity.potentialReturn / 20).toFixed(1)}x / ano
                        </span>
                    </div>
                    <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 text-center">
                        <span className="text-[10px] text-slate-500 uppercase block mb-1 font-bold tracking-widest">Complexidade</span>
                        <span className={`text-2xl font-bold font-outfit ${opportunity.complexity < 4 ? 'text-emerald-400' : opportunity.complexity < 7 ? 'text-amber-400' : 'text-rose-400'}`}>
                            {opportunity.complexity < 4 ? 'Baixa' : opportunity.complexity < 7 ? 'Média' : 'Alta'}
                        </span>
                    </div>
                </div>

                <div className="p-6 bg-slate-900/50 border border-slate-800 rounded-2xl mb-8">
                    <h5 className="text-slate-200 font-bold mb-3 uppercase text-[10px] tracking-widest border-l-4 border-indigo-500 pl-3">Justificativa Estratégica</h5>
                    <p className="text-sm text-slate-400 leading-relaxed italic">
                        "Esta oportunidade foi identificada como prioridade máxima por atacar um gargalo que consome mais de 40 horas mensais da equipe sênior, com alto potencial de automação generativa."
                    </p>
                </div>

                <button 
                    onClick={onClose}
                    className="w-full py-5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all shadow-2xl shadow-slate-900/20 text-xs uppercase tracking-widest flex items-center justify-center gap-3 group"
                >
                    FECHAR
                </button>
            </div>
        </div>
    );
};
