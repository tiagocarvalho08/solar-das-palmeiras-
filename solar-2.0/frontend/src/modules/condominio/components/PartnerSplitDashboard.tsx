import React, { useState, useMemo } from 'react';
import { 
    Check,
    Copy, 
    Send, 
    Users, 
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCw, 
    ShieldCheck 
} from 'lucide-react';
import type { 
    FinancialTransaction, 
    Partner, 
    PartnerBalance, 
    SettlementTransfer 
} from '../types';

interface PartnerSplitDashboardProps {
    transactions: FinancialTransaction[];
    partners: Partner[];
    onTriggerToast?: (msg: string) => void;
}

type FilterMode = 'QUINZENAL' | 'MENSAL' | 'TRIMESTRAL' | 'CUSTOM_DAYS' | 'CUSTOM_RANGE' | 'TODOS';

export const PartnerSplitDashboard: React.FC<PartnerSplitDashboardProps> = ({
    transactions,
    partners,
    onTriggerToast
}) => {
    const [filterMode, setFilterMode] = useState<FilterMode>('MENSAL');
    const [customDays, setCustomDays] = useState<number>(30);
    const [startDate, setStartDate] = useState<string>(() => {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
    const [copiedPixId, setCopiedPixId] = useState<string | null>(null);

    // Filter transactions by period / days
    const filteredTransactions = useMemo(() => {
        const now = new Date();
        now.setHours(23, 59, 59, 999);

        return transactions.filter((t: FinancialTransaction) => {
            const tDate = new Date(t.dueDate);
            if (isNaN(tDate.getTime())) return true;

            if (filterMode === 'QUINZENAL') {
                const diffTime = Math.abs(now.getTime() - tDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= 15;
            }

            if (filterMode === 'MENSAL') {
                const diffTime = Math.abs(now.getTime() - tDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= 30;
            }

            if (filterMode === 'TRIMESTRAL') {
                const diffTime = Math.abs(now.getTime() - tDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= 90;
            }

            if (filterMode === 'CUSTOM_DAYS') {
                const diffTime = Math.abs(now.getTime() - tDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                return diffDays <= Math.max(1, customDays);
            }

            if (filterMode === 'CUSTOM_RANGE') {
                const sDate = startDate ? new Date(startDate + 'T00:00:00') : new Date(0);
                const eDate = endDate ? new Date(endDate + 'T23:59:59') : new Date(8640000000000000);
                return tDate >= sDate && tDate <= eDate;
            }

            return true; // TODOS
        });
    }, [transactions, filterMode, customDays, startDate, endDate]);

    // Calculate totals per partner
    const { partnerBalances, totalPropertyExpenses, totalRanchoExpenses, totalPartnerExpenses, settlementTransfers } = useMemo(() => {
        // 1. Total expenses paid for the property (only DESPESA_OPERACIONAL that was paid)
        const paidExpenses = filteredTransactions.filter((t: FinancialTransaction) => t.type === 'DESPESA_OPERACIONAL' && t.status === 'PAGA');
        const totalExpenses = paidExpenses.reduce((sum: number, t: FinancialTransaction) => sum + t.amount, 0);

        let totalRanchoPaid = 0;

        // 2. Build map per partner
        const balancesMap: Record<string, PartnerBalance> = {};

        partners.forEach((p: Partner) => {
            balancesMap[p.id] = {
                partnerId: p.id,
                partnerName: p.name,
                sharePercentage: p.sharePercentage,
                totalExpensesPaid: 0,
                totalAportes: 0,
                totalRetiradas: 0,
                totalInvestedNet: 0,
                fairShareExpenses: 0,
                netBalance: 0,
                pixKey: p.pixKey
            };
        });

        // 3. Accumulate amounts from transactions
        filteredTransactions.forEach((t: FinancialTransaction) => {
            if (t.status !== 'PAGA') return;

            // Despesas pagas pelo Caixa do Rancho
            if (t.type === 'DESPESA_OPERACIONAL' && (t.paidByPartnerId === 'rancho' || t.paidByPartnerName === 'Caixa do Rancho')) {
                totalRanchoPaid += t.amount;
            }
            // Despesas pagas por um sócio específico
            else if (t.type === 'DESPESA_OPERACIONAL' && t.paidByPartnerId && balancesMap[t.paidByPartnerId]) {
                balancesMap[t.paidByPartnerId].totalExpensesPaid += t.amount;
            }
            // Aportes de capital feitos por um sócio
            if (t.type === 'APORTE_SOCIO' && t.paidByPartnerId && balancesMap[t.paidByPartnerId]) {
                balancesMap[t.paidByPartnerId].totalAportes += t.amount;
            }
            // Retiradas de lucro colhidas por um sócio
            if (t.type === 'RETIRADA_LUCRO' && t.targetPartnerId && balancesMap[t.targetPartnerId]) {
                balancesMap[t.targetPartnerId].totalRetiradas += t.amount;
            }
        });

        const totalPartnerPaid = totalExpenses - totalRanchoPaid;

        // 4. Calculate Net Balance for each partner based on out-of-pocket expenses
        const balanceList = Object.values(balancesMap).map((b: PartnerBalance) => {
            b.fairShareExpenses = (totalPartnerPaid * b.sharePercentage) / 100;
            const totalSpent = b.totalExpensesPaid + b.totalAportes;
            b.totalInvestedNet = totalSpent;
            b.netBalance = totalSpent - b.fairShareExpenses;
            return b;
        });

        // 5. Calculate Settlement Transfers (Debtors -> Creditors)
        const debtors = balanceList.filter((b: PartnerBalance) => b.netBalance < -0.01).map((b: PartnerBalance) => ({ ...b, remaining: Math.abs(b.netBalance) }));
        const creditors = balanceList.filter((b: PartnerBalance) => b.netBalance > 0.01).map((b: PartnerBalance) => ({ ...b, remaining: b.netBalance }));
        const transfers: SettlementTransfer[] = [];

        debtors.forEach(debtor => {
            creditors.forEach(creditor => {
                if (debtor.remaining <= 0.01 || creditor.remaining <= 0.01) return;

                const amountToTransfer = Math.min(debtor.remaining, creditor.remaining);
                debtor.remaining -= amountToTransfer;
                creditor.remaining -= amountToTransfer;

                transfers.push({
                    id: `trans-${debtor.partnerId}-${creditor.partnerId}`,
                    fromPartnerId: debtor.partnerId,
                    fromPartnerName: debtor.partnerName,
                    toPartnerId: creditor.partnerId,
                    toPartnerName: creditor.partnerName,
                    amount: amountToTransfer,
                    pixKey: creditor.pixKey || 'pix@solardaspalmeiras.com.br'
                });
            });
        });

        return {
            partnerBalances: balanceList,
            totalPropertyExpenses: totalExpenses,
            totalRanchoExpenses: totalRanchoPaid,
            totalPartnerExpenses: totalPartnerPaid,
            settlementTransfers: transfers
        };
    }, [filteredTransactions, partners]);

    const handleCopyPix = (pixKey: string, transferId: string) => {
        navigator.clipboard.writeText(pixKey);
        setCopiedPixId(transferId);
        onTriggerToast?.('Chave PIX copiada para a área de transferência!');
        setTimeout(() => setCopiedPixId(null), 2500);
    };

    const handleSendWhatsappSettlement = (transfer: SettlementTransfer) => {
        const text = `🤝 *Acerto de Contas - Solar das Palmeiras*\n\n` +
            `Olá *${transfer.fromPartnerName}*,\n` +
            `No fechamento das despesas do período selecionado, o acerto dos sócios ficou assim:\n\n` +
            `💸 *Valor a transferir:* R$ ${transfer.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n` +
            `👤 *Favorecido:* ${transfer.toPartnerName}\n` +
            `🔑 *Chave PIX:* ${transfer.pixKey}\n\n` +
            `Favor enviar o comprovante assim que realizar o PIX. Obrigado! 🌴`;

        const encoded = encodeURIComponent(text);
        window.open(`https://wa.me/?text=${encoded}`, '_blank');
        onTriggerToast?.('Mensagem de acerto preparada para envio no WhatsApp!');
    };

    return (
        <div className="space-y-4 md:space-y-6">
            {/* BARRA SUPERIOR DE CONTROLE E FILTROS DE DIAS */}
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/80 shadow-2xs space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center space-x-2.5">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold">
                            <Users className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
                                Acerto de Contas & Split dos Sócios
                            </h2>
                            <p className="text-[11px] text-slate-500 font-medium">
                                Compensação automática de despesas e aportes entre os sócios
                            </p>
                        </div>
                    </div>

                    {/* FILTRO DE PERÍODO TEMPORAL DE DIAS */}
                    <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 text-xs font-bold self-start md:self-auto">
                        <button
                            type="button"
                            onClick={() => setFilterMode('QUINZENAL')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'QUINZENAL'
                                    ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200 font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            15 Dias
                        </button>

                        <button
                            type="button"
                            onClick={() => setFilterMode('MENSAL')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'MENSAL'
                                    ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200 font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            30 Dias
                        </button>

                        <button
                            type="button"
                            onClick={() => setFilterMode('TRIMESTRAL')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'TRIMESTRAL'
                                    ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200 font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            90 Dias
                        </button>

                        <button
                            type="button"
                            onClick={() => setFilterMode('CUSTOM_DAYS')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'CUSTOM_DAYS'
                                    ? 'bg-emerald-800 text-white shadow-2xs font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Últimos X Dias
                        </button>

                        <button
                            type="button"
                            onClick={() => setFilterMode('CUSTOM_RANGE')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'CUSTOM_RANGE'
                                    ? 'bg-emerald-800 text-white shadow-2xs font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            📅 Intervalo
                        </button>

                        <button
                            type="button"
                            onClick={() => setFilterMode('TODOS')}
                            className={`px-2.5 py-1.5 rounded-lg transition-all ${
                                filterMode === 'TODOS'
                                    ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200 font-extrabold'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Todos
                        </button>
                    </div>
                </div>

                {/* PAINEL INLINE: ÚLTIMOS X DIAS */}
                {filterMode === 'CUSTOM_DAYS' && (
                    <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-semibold animate-in fade-in">
                        <div className="flex items-center space-x-2">
                            <span className="text-slate-600 font-bold">Filtrar transações dos últimos:</span>
                            <input 
                                type="number" 
                                min="1" 
                                max="1000"
                                value={customDays}
                                onChange={(e) => setCustomDays(Math.max(1, Number(e.target.value)))}
                                className="w-20 h-8 bg-white border border-slate-300 rounded-lg px-2.5 font-black text-slate-900 text-center outline-none focus:border-slate-800 shadow-2xs"
                            />
                            <span className="text-slate-700 font-bold">dias</span>
                        </div>

                        <div className="flex items-center space-x-1 overflow-x-auto">
                            {[7, 14, 30, 45, 60, 90, 180, 365].map(d => (
                                <button
                                    key={d}
                                    type="button"
                                    onClick={() => setCustomDays(d)}
                                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold transition-all ${
                                        customDays === d ? 'bg-slate-900 text-white shadow-2xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    {d}d
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* PAINEL INLINE: INTERVALO DE DATAS */}
                {filterMode === 'CUSTOM_RANGE' && (
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center space-x-4 text-xs font-semibold animate-in fade-in">
                        <div className="flex items-center space-x-2">
                            <label className="text-slate-600 font-bold">Data Inicial:</label>
                            <input 
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="h-8 bg-white border border-slate-300 rounded-lg px-2.5 font-bold text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                            />
                        </div>

                        <div className="flex items-center space-x-2">
                            <label className="text-slate-600 font-bold">Data Final:</label>
                            <input 
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="h-8 bg-white border border-slate-300 rounded-lg px-2.5 font-bold text-slate-900 outline-none focus:border-slate-800 shadow-2xs"
                            />
                        </div>

                        {(startDate || endDate) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setStartDate('');
                                    setEndDate('');
                                }}
                                className="text-[11px] text-rose-700 hover:text-rose-900 font-bold underline ml-auto"
                            >
                                Limpar Datas
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* RESUMO GERAL DAS DESPESAS DO RANCHO */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                    <div>
                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Total Despesas Rancho</span>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                            R$ {totalPropertyExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </h3>
                    </div>
                    <div className="text-[10px] text-slate-600 font-semibold mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                        <span>🏦 Caixa Rancho: <strong>R$ {totalRanchoExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                        <span>👤 Sócios: <strong>R$ {totalPartnerExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                    </div>
                </div>

                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
                    <div>
                        <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">Quota Justa por Sócio</span>
                        <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                            R$ {(totalPartnerExpenses / Math.max(partners.length, 1)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </h3>
                    </div>
                    <span className="text-[10px] text-slate-500 font-semibold mt-2 pt-2 border-t border-slate-200/60 block">
                        Baseada nos desembolsos ({100 / Math.max(partners.length, 1)}% para cada)
                    </span>
                </div>

                <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200/80 shadow-2xs flex flex-col justify-between">
                    <span className="text-[10px] font-extrabold text-emerald-800 uppercase tracking-wider block">Situação do Balanço</span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-emerald-950 mt-1 flex items-center space-x-1.5">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 inline" />
                        <span>{settlementTransfers.length === 0 ? 'Equilibrado' : `${settlementTransfers.length} Acerto(s)`}</span>
                    </h3>
                    <span className="text-[10px] text-emerald-800 font-semibold mt-1">
                        {settlementTransfers.length === 0 ? 'Nenhum sócio deve nada' : 'Pendência de transferência identificada'}
                    </span>
                </div>
            </div>

            {/* CARDS DE SALDO INDIVIDUAL DOS SÓCIOS E DO CAIXA DO RANCHO (3ª PESSOA) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {partnerBalances.map(pb => {
                    const isCreditor = pb.netBalance > 0.01;
                    const isDebtor = pb.netBalance < -0.01;

                    return (
                        <div 
                            key={`partner-card-${pb.partnerId}`} 
                            className={`p-4 sm:p-5 rounded-xl border transition-all bg-white shadow-2xs space-y-3 flex flex-col justify-between ${
                                isCreditor ? 'border-emerald-300 ring-1 ring-emerald-200/60' :
                                isDebtor ? 'border-rose-300 ring-1 ring-rose-200/60' :
                                'border-slate-200'
                            }`}
                        >
                            {/* HEADER DO SÓCIO */}
                            <div>
                                <div className="flex justify-between items-start gap-2">
                                    <div className="flex items-center space-x-2.5">
                                        <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                                            {pb.partnerName.slice(0, 2).toUpperCase()}
                                        </div>
                                        <div>
                                            <h4 className="font-extrabold text-xs text-slate-900">{pb.partnerName}</h4>
                                            <span className="text-[10px] text-slate-500 font-semibold">Sócio Proprietário</span>
                                        </div>
                                    </div>

                                    <div className="shrink-0">
                                        {isCreditor && (
                                            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-black text-[10px] uppercase tracking-wide inline-flex items-center space-x-1">
                                                <ArrowUpRight className="w-3.5 h-3.5" />
                                                <span>A RECEBER: R$ {pb.netBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </span>
                                        )}

                                        {isDebtor && (
                                            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200 font-black text-[10px] uppercase tracking-wide inline-flex items-center space-x-1">
                                                <ArrowDownLeft className="w-3.5 h-3.5" />
                                                <span>A PAGAR: R$ {Math.abs(pb.netBalance).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                            </span>
                                        )}

                                        {!isCreditor && !isDebtor && (
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                                                QUITADO (R$ 0,00)
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* DESCRITIVO DE GASTOS */}
                                <div className="grid grid-cols-2 gap-2 text-xs pt-3">
                                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Despesas Pagas</span>
                                        <strong className="text-slate-900 font-extrabold text-xs">
                                            R$ {pb.totalExpensesPaid.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>

                                    <div className="bg-blue-50/60 p-2.5 rounded-lg border border-blue-100">
                                        <span className="text-[9px] text-blue-800 font-bold uppercase tracking-wider block">Aportes Extra</span>
                                        <strong className="text-blue-950 font-extrabold text-xs">
                                            R$ {pb.totalAportes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>

                                    <div className="bg-amber-50/60 p-2.5 rounded-lg border border-amber-100">
                                        <span className="text-[9px] text-amber-800 font-bold uppercase tracking-wider block">Retiradas</span>
                                        <strong className="text-amber-950 font-extrabold text-xs">
                                            R$ {pb.totalRetiradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>

                                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Quota Justa</span>
                                        <strong className="text-slate-900 font-extrabold text-xs">
                                            R$ {pb.fairShareExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {/* CARD DA TERCEIRA PESSOA: SOLAR DAS PALMEIRAS (CAIXA DO RANCHO) */}
                <div className="p-4 sm:p-5 rounded-xl border border-blue-200 ring-1 ring-blue-100 bg-gradient-to-b from-blue-50/50 to-white shadow-2xs space-y-3 flex flex-col justify-between">
                    <div>
                        <div className="flex justify-between items-start gap-2">
                            <div className="flex items-center space-x-2.5">
                                <div className="w-9 h-9 rounded-full bg-blue-900 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                                    🏡
                                </div>
                                <div>
                                    <h4 className="font-extrabold text-xs text-slate-900">Caixa do Rancho (Propriedade)</h4>
                                    <span className="text-[10px] text-blue-700 font-bold uppercase tracking-wider">Fundo Comum • 3ª Pessoa</span>
                                </div>
                            </div>

                            <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-950 border border-blue-200 font-black text-[10px] uppercase tracking-wide inline-flex items-center space-x-1 shrink-0">
                                <span>CAIXA DA CASA</span>
                            </span>
                        </div>

                        {/* METRICAS DO CAIXA DO RANCHO */}
                        <div className="grid grid-cols-2 gap-2 text-xs pt-3">
                            <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                                <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Pagas pelo Rancho</span>
                                <strong className="text-slate-900 font-extrabold text-xs">
                                    R$ {totalRanchoExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </strong>
                            </div>

                            <div className="bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-200">
                                <span className="text-[9px] text-emerald-800 font-bold uppercase tracking-wider block">Do Bolso dos Sócios</span>
                                <strong className="text-emerald-950 font-extrabold text-xs">
                                    R$ {totalPartnerExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className="p-2.5 bg-blue-50/80 rounded-lg border border-blue-200/80 text-[10px] text-blue-900 font-semibold leading-relaxed">
                        💡 <strong>Caixa Independente:</strong> Despesas pagas pelo Caixa do Rancho usam a receita de locações e não geram acerto direto entre sócios.
                    </div>
                </div>
            </div>

            {/* SEÇÃO DE LIQUIDAÇÃO E ACERTO EXPLICITO (QUEM DEVE PARA QUEM) */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
                    <RefreshCw className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 uppercase tracking-tight">
                        Instruções de Acerto de Contas (Liquidação Automática)
                    </h3>
                </div>

                {settlementTransfers.length === 0 ? (
                    <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 text-center text-xs text-emerald-900 font-bold flex items-center justify-center space-x-2">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Todos os sócios estão 100% quites no período selecionado! Não há transferências pendentes.</span>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {settlementTransfers.map(st => (
                            <div 
                                key={st.id}
                                className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                                <div className="flex items-center space-x-3">
                                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-800 font-bold text-xs flex items-center justify-center shrink-0">
                                        💸
                                    </div>
                                    <div>
                                        <p className="text-xs sm:text-sm font-medium text-slate-900">
                                            <strong className="text-rose-900 font-extrabold">{st.fromPartnerName}</strong> deve transferir{' '}
                                            <strong className="text-slate-950 font-black text-sm">R$ {st.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>{' '}
                                            para <strong className="text-emerald-900 font-extrabold">{st.toPartnerName}</strong>
                                        </p>
                                        <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">
                                            Chave PIX ({st.toPartnerName}): <code className="bg-slate-200/80 px-1.5 py-0.5 rounded text-slate-800 font-mono font-bold">{st.pixKey}</code>
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center space-x-2 self-end sm:self-auto shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => handleCopyPix(st.pixKey || '', st.id)}
                                        className="h-8 px-3 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-lg border border-slate-200 shadow-2xs flex items-center space-x-1.5 transition-all"
                                    >
                                        {copiedPixId === st.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
                                        <span>{copiedPixId === st.id ? 'Copiado!' : 'Copiar PIX'}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleSendWhatsappSettlement(st)}
                                        className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-lg shadow-2xs flex items-center space-x-1.5 transition-all"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>Enviar no WhatsApp</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PartnerSplitDashboard;
