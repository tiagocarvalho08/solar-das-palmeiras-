import React, { useState } from 'react';
import { X, DollarSign, CheckCircle2 } from 'lucide-react';
import type { Despesa } from '../context/CondominioContext';
import { formatBRLInputDisplay, parseBRLInputValue } from '../utils/currencyMask';

interface EditExpenseModalProps {
    despesa: Despesa | null;
    onClose: () => void;
    onSave: (id: string, amount: number, paidBy: string, markAsPaid?: boolean) => void;
}

export const EditExpenseModal: React.FC<EditExpenseModalProps> = ({
    despesa,
    onClose,
    onSave
}) => {
    if (!despesa) return null;

    const [amount, setAmount] = useState<number>(despesa.amount || 0);
    const [formattedAmount, setFormattedAmount] = useState<string>(formatBRLInputDisplay(despesa.amount || 0));
    const [paidBy, setPaidBy] = useState<string>(despesa.paidBy || 'Caixa do Rancho');

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawVal = e.target.value;
        const numericVal = parseBRLInputValue(rawVal);
        setAmount(numericVal);
        setFormattedAmount(formatBRLInputDisplay(numericVal));
    };

    const handleSaveOnly = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(despesa.id, amount, paidBy, false);
        onClose();
    };

    const handleSaveAndPay = () => {
        onSave(despesa.id, amount, paidBy, true);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3.5 sm:p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200/90 space-y-4">
                
                {/* MODAL HEADER */}
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold">
                            <DollarSign className="w-4 h-4" />
                        </div>
                        <div>
                            <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                                Informar Valor do Mês
                            </h3>
                            <p className="text-[11px] text-slate-500 font-medium">
                                {despesa.title}
                            </p>
                        </div>
                    </div>
                    <button 
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSaveOnly} className="space-y-4 text-xs font-medium">
                    
                    {/* CAMPO DE VALOR COM MÁSCARA BRL */}
                    <div>
                        <label className="block text-slate-600 mb-1 font-bold">Valor da Conta no Mês (R$) *</label>
                        <input 
                            type="text" 
                            autoFocus
                            required 
                            value={formattedAmount} 
                            onChange={handleAmountChange} 
                            className="w-full h-11 bg-white border border-slate-300 rounded-xl px-3 text-emerald-900 outline-none focus:border-slate-800 font-black text-base tracking-tight shadow-2xs" 
                        />
                    </div>

                    {/* SELETOR DE QUEM PAGOU */}
                    <div>
                        <label className="block text-slate-600 mb-1 font-bold">Quem Pagou / Responsável?</label>
                        <select 
                            value={paidBy} 
                            onChange={e => setPaidBy(e.target.value)}
                            className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                        >
                            <option value="Caixa do Rancho">🏦 Caixa do Rancho (Caixa Comum da Propriedade)</option>
                            <option value="Tiago Carvalho">👤 Tiago Carvalho</option>
                            <option value="Carlos Souza">👤 Carlos Souza</option>
                        </select>
                    </div>

                    {/* BOTÕES DE AÇÃO */}
                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full sm:w-1/3 h-10 border border-slate-200 rounded-xl font-bold text-slate-700 hover:bg-slate-50 transition-all text-xs"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="w-full sm:w-1/3 h-10 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-xl font-bold transition-all text-xs"
                        >
                            Salvar Valor
                        </button>
                        <button
                            type="button"
                            onClick={handleSaveAndPay}
                            className="w-full sm:w-1/3 h-10 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-extrabold transition-all text-xs flex items-center justify-center space-x-1 shadow-2xs"
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Salvar & Pagar</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
