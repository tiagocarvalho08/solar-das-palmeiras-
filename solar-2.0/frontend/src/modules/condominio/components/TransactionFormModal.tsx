import React, { useState } from 'react';
import { 
    X,
    PlusCircle,
    Info,
    Repeat
} from 'lucide-react';
import type { 
    FinancialTransaction, 
    TransactionType, 
    RecurrenceFrequency, 
    Partner 
} from '../types';
import { formatBRLInputDisplay, parseBRLInputValue } from '../utils/currencyMask';

interface TransactionFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (transactionData: Omit<FinancialTransaction, 'id' | 'createdAt'> & { totalInstallments?: number }) => void;
    partners: Partner[];
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
    isOpen,
    onClose,
    onSubmit,
    partners
}) => {
    const [title, setTitle] = useState('');
    const [amount, setAmount] = useState<number>(300);
    const [formattedAmount, setFormattedAmount] = useState<string>(formatBRLInputDisplay(300));
    const [dueDate, setDueDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [type, setType] = useState<TransactionType>('DESPESA_OPERACIONAL');
    const [category, setCategory] = useState<string>('Manutenção');
    const [paidByPartnerId, setPaidByPartnerId] = useState<string>(partners[0]?.id || 'p-1');
    const [targetPartnerId, setTargetPartnerId] = useState<string>(partners[0]?.id || 'p-1');
    const [status, setStatus] = useState<'PAGA' | 'A PAGAR'>('A PAGAR');

    // Handle real-time BRL currency mask on change
    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawVal = e.target.value;
        const numericVal = parseBRLInputValue(rawVal);
        setAmount(numericVal);
        setFormattedAmount(formatBRLInputDisplay(numericVal));
    };

    // Toggle Recorrência
    const [isRecurrent, setIsRecurrent] = useState<boolean>(false);
    const [frequency, setFrequency] = useState<RecurrenceFrequency>('MENSAL');

    // Seletor Parcelamento
    const [isInstallment, setIsInstallment] = useState<boolean>(false);
    const [totalInstallments, setTotalInstallments] = useState<number>(3);

    if (!isOpen) return null;

    const installmentAmount = isInstallment && totalInstallments > 0 ? (amount / totalInstallments) : amount;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || amount <= 0) return;

        const isRanchoPaid = paidByPartnerId === 'rancho';
        const selectedPaidBy = isRanchoPaid ? null : partners.find((p: Partner) => p.id === paidByPartnerId);
        const selectedTarget = partners.find((p: Partner) => p.id === targetPartnerId);

        onSubmit({
            title: title.trim(),
            amount,
            dueDate,
            type,
            category,
            status,
            propertyName: 'Solar das Palmeiras',
            paidByPartnerId: (type === 'DESPESA_OPERACIONAL' || type === 'APORTE_SOCIO') ? paidByPartnerId : undefined,
            paidByPartnerName: (type === 'DESPESA_OPERACIONAL' || type === 'APORTE_SOCIO') 
                ? (isRanchoPaid ? 'Caixa do Rancho' : selectedPaidBy?.name) 
                : undefined,
            targetPartnerId: type === 'RETIRADA_LUCRO' ? targetPartnerId : undefined,
            targetPartnerName: type === 'RETIRADA_LUCRO' ? selectedTarget?.name : undefined,
            recurrence: isRecurrent ? { isRecurrent: true, frequency } : undefined,
            installment: isInstallment ? { isInstallment: true, totalInstallments, currentInstallment: 1 } : undefined,
            totalInstallments: isInstallment ? totalInstallments : 1,
            notes: ''
        });

        // Reset form
        setTitle('');
        setAmount(300);
        setFormattedAmount(formatBRLInputDisplay(300));
        setIsRecurrent(false);
        setIsInstallment(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3.5 sm:p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/90 space-y-4 max-h-[92vh] overflow-y-auto">
                
                {/* MODAL HEADER */}
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 rounded-lg bg-[#1E293B] text-white flex items-center justify-center font-bold">
                            <PlusCircle className="w-4.5 h-4.5" />
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                            Novo Lançamento Financeiro
                        </h3>
                    </div>
                    <button 
                        type="button"
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
                    
                    {/* TIPO DE TRANSAÇÃO (SELETOR COMPACTO SEM ABAS EXCESSIVAS) */}
                    <div>
                        <label className="block text-slate-600 mb-1 font-bold">Tipo de Transação *</label>
                        <select
                            value={type}
                            onChange={e => {
                                const val = e.target.value as TransactionType;
                                setType(val);
                                if (val === 'DESPESA_OPERACIONAL') setCategory('Manutenção');
                                if (val === 'RECEITA_OPERACIONAL') setCategory('Aluguel Diária');
                                if (val === 'APORTE_SOCIO') setCategory('Capital Social');
                                if (val === 'RETIRADA_LUCRO') setCategory('Pró-Labore');
                            }}
                            className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                        >
                            <option value="DESPESA_OPERACIONAL">🔴 Despesa Operacional (Contas, faxina, compras)</option>
                            <option value="RECEITA_OPERACIONAL">🟢 Receita Operacional (Locação / Diárias)</option>
                            <option value="APORTE_SOCIO">🔵 Aporte de Sócio (Injeção de capital)</option>
                            <option value="RETIRADA_LUCRO">🟡 Retirada de Lucro (Distribuição pró-labore)</option>
                        </select>
                    </div>

                    {/* TÍTULO DA TRANSAÇÃO */}
                    <div>
                        <label className="block text-slate-600 mb-1 font-bold">Título / Descrição *</label>
                        <input 
                            type="text" 
                            required 
                            value={title} 
                            onChange={e => setTitle(e.target.value)} 
                            placeholder={
                                type === 'DESPESA_OPERACIONAL' ? 'Ex: Conta de Energia Enel' :
                                type === 'RECEITA_OPERACIONAL' ? 'Ex: Reserva Fim de Semana Família Silva' :
                                type === 'APORTE_SOCIO' ? 'Ex: Aporte Reformas da Piscina' : 'Ex: Distribuição Lucro Julho'
                            }
                            className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-semibold text-xs" 
                        />
                    </div>

                    {/* VALOR COM MÁSCARA MONETÁRIA BRL EM TEMPO REAL */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Valor Total (R$) *</label>
                            <input 
                                type="text" 
                                required 
                                value={formattedAmount} 
                                onChange={handleAmountChange} 
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-emerald-800 outline-none focus:border-slate-800 font-black text-sm tracking-tight shadow-2xs" 
                            />
                        </div>

                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Vencimento / Data *</label>
                            <input 
                                type="date" 
                                required 
                                value={dueDate} 
                                onChange={e => setDueDate(e.target.value)} 
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-medium text-xs" 
                            />
                        </div>
                    </div>

                    {/* SELEÇÃO DO SÓCIO OU CAIXA DO RANCHO */}
                    {(type === 'DESPESA_OPERACIONAL' || type === 'APORTE_SOCIO') && (
                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Quem Pagou / Aportou?</label>
                            <select 
                                value={paidByPartnerId} 
                                onChange={e => setPaidByPartnerId(e.target.value)}
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                            >
                                {type === 'DESPESA_OPERACIONAL' && (
                                    <option value="rancho">🏦 Caixa do Rancho (Caixa Comum da Propriedade)</option>
                                )}
                                {partners.map((p: Partner) => (
                                    <option key={p.id} value={p.id}>👤 {p.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {type === 'RETIRADA_LUCRO' && (
                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Quem Recebeu a Retirada? (Sócio)</label>
                            <select 
                                value={targetPartnerId} 
                                onChange={e => setTargetPartnerId(e.target.value)}
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                            >
                                {partners.map(p => (
                                    <option key={p.id} value={p.id}>👤 {p.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* CATEGORIA E STATUS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Categoria *</label>
                            <select 
                                value={category} 
                                onChange={e => setCategory(e.target.value)} 
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                            >
                                <option value="Manutenção">Manutenção</option>
                                <option value="Limpeza">Limpeza / Insumos</option>
                                <option value="Contas Fixas">Contas Fixas (Água, Luz, Net)</option>
                                <option value="Aluguel Diária">Aluguel / Diárias</option>
                                <option value="Capital Social">Capital Social / Reformas</option>
                                <option value="Pró-Labore">Pró-Labore / Lucros</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-slate-600 mb-1 font-bold">Status do Pagamento *</label>
                            <select 
                                value={status} 
                                onChange={e => setStatus(e.target.value as any)} 
                                className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3 text-slate-900 outline-none focus:border-slate-800 font-semibold text-xs"
                            >
                                <option value="A PAGAR">🔴 A PAGAR (Pendente)</option>
                                <option value="PAGA">🟢 PAGA (Quitada)</option>
                            </select>
                        </div>
                    </div>

                    {/* PAINEL DE RECORRÊNCIA E PARCELAMENTO (2 NOVAS OPÇÕES REQUISITADAS) */}
                    <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-900 text-xs flex items-center space-x-1.5">
                                <Repeat className="w-4 h-4 text-emerald-700" />
                                <span>Opções Avançadas de Pagamento</span>
                            </span>
                        </div>

                        {/* TOGGLE RECORRENTE */}
                        <div className="flex items-center justify-between pt-1">
                            <div>
                                <span className="font-bold text-slate-800 text-xs block">Lançamento Recorrente</span>
                                <span className="text-[10px] text-slate-500">Repetição periódica automática</span>
                            </div>
                            <input 
                                type="checkbox"
                                checked={isRecurrent}
                                onChange={e => {
                                    setIsRecurrent(e.target.checked);
                                    if (e.target.checked) setIsInstallment(false);
                                }}
                                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                            />
                        </div>

                        {isRecurrent && (
                            <div className="pt-2 animate-in fade-in">
                                <label className="block text-slate-600 mb-1 font-bold text-[11px]">Frequência da Recorrência</label>
                                <select 
                                    value={frequency} 
                                    onChange={e => setFrequency(e.target.value as any)}
                                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-semibold text-xs"
                                >
                                    <option value="MENSAL">Mensal (Todo Mês)</option>
                                    <option value="QUINZENAL">Quinzenal (A cada 15 dias)</option>
                                    <option value="SEMANAL">Semanal (Toda semana)</option>
                                    <option value="ANUAL">Anual (Todo ano)</option>
                                </select>
                            </div>
                        )}

                        {/* SELETOR PARCELADO */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                            <div>
                                <span className="font-bold text-slate-800 text-xs block">Lançamento Parcelado</span>
                                <span className="text-[10px] text-slate-500">Gerar plano de parcelas fracionadas</span>
                            </div>
                            <input 
                                type="checkbox"
                                checked={isInstallment}
                                onChange={e => {
                                    setIsInstallment(e.target.checked);
                                    if (e.target.checked) setIsRecurrent(false);
                                }}
                                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                            />
                        </div>

                        {isInstallment && (
                            <div className="pt-2 space-y-2 animate-in fade-in">
                                <label className="block text-slate-600 font-bold text-[11px]">Número de Parcelas</label>
                                <select 
                                    value={totalInstallments} 
                                    onChange={e => setTotalInstallments(Number(e.target.value))}
                                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-extrabold text-xs"
                                >
                                    {[2, 3, 4, 5, 6, 10, 12, 18, 24].map(n => (
                                        <option key={n} value={n}>{n}x de R$ {(amount / n).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</option>
                                    ))}
                                </select>
                                
                                <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-[11px] text-emerald-900 font-semibold flex items-center space-x-1.5">
                                    <Info className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>Serão geradas {totalInstallments} parcelas mensais de R$ {installmentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} cada.</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* BOTÕES DE AÇÃO */}
                    <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
                        <button 
                            type="button" 
                            onClick={onClose} 
                            className="h-10 px-4 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-bold min-h-[44px]"
                        >
                            Cancelar
                        </button>
                        <button 
                            type="submit" 
                            className="h-10 px-5 bg-[#1E293B] hover:bg-slate-900 text-white rounded-xl font-bold shadow-2xs min-h-[44px]"
                        >
                            Salvar Lançamento
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default TransactionFormModal;
