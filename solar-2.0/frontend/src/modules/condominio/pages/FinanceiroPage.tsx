import React, { useState } from 'react';
import { 
    DollarSign, ArrowUpRight, ArrowDownRight, Download, Plus, Building2, Send, FileText
} from 'lucide-react';
import { useCondominio } from '../context/CondominioContext';
import { PartnerSplitDashboard } from '../components/PartnerSplitDashboard';
import { TransactionFormModal } from '../components/TransactionFormModal';
import { DueNotificationsBanner } from '../components/DueNotificationsBanner';
import { EditExpenseModal } from '../components/EditExpenseModal';
import { formatBRL } from '../utils/currencyMask';
import type { Despesa } from '../context/CondominioContext';

const MONTH_NAMES_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MONTH_NAMES_FULL = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const parseBrazilianMonthIndex = (dateStr: string): number => {
    if (!dateStr) return 0;
    const parts = dateStr.split('/');
    if (parts.length === 3) {
        return parseInt(parts[1], 10) - 1; // 0-indexed month (01 -> 0 = Jan)
    }
    const dashParts = dateStr.split('-');
    if (dashParts.length === 3) {
        return parseInt(dashParts[1], 10) - 1;
    }
    return new Date(dateStr).getMonth();
};

export const FinanceiroPage: React.FC = () => {
    const { reservas, despesas, transactions, partners, addTransaction, toggleDespesaStatus, updateDespesaAmount } = useCondominio();

    const [selectedMonthIndex, setSelectedMonthIndex] = useState<number | null>(null); // Null = Balanço Anual Geral (Todas as 103 despesas)
    const [activeSubTab, setActiveSubTab] = useState<'balanco' | 'split' | 'dre_detalhado' | 'receitas' | 'despesas'>('balanco');
    const [despesaStatusFilter, setDespesaStatusFilter] = useState<'todas' | 'a_pagar' | 'pagas'>('todas');
    const [showAddDespesaModal, setShowAddDespesaModal] = useState(false);
    const [editingDespesa, setEditingDespesa] = useState<Despesa | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    const renderMoney = (val: number) => {
        return formatBRL(val);
    };

    const triggerToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    // Calculate monthly aggregated data for DRE chart (12 months of 2026)
    const monthlyData = MONTH_NAMES_SHORT.map((mShort, idx) => {
        const monthRes = reservas.filter(r => r.month === idx);
        const monthDesp = despesas.filter(d => parseBrazilianMonthIndex(d.dueDate) === idx);

        const receitas = monthRes.reduce((sum, r) => sum + r.totalAmount, 0);
        const despesasTotal = monthDesp.reduce((sum, d) => sum + d.amount, 0);
        const resultado = receitas - despesasTotal;

        return {
            monthIndex: idx,
            shortName: mShort,
            fullName: MONTH_NAMES_FULL[idx],
            receitas,
            despesas: despesasTotal,
            resultado
        };
    });

    // Filter transaction lists based on selected chart month (or all if null)
    const filteredReservas = selectedMonthIndex === null 
        ? reservas 
        : reservas.filter(r => r.month === selectedMonthIndex);

    const filteredDespesas = selectedMonthIndex === null 
        ? despesas 
        : despesas.filter(d => parseBrazilianMonthIndex(d.dueDate) === selectedMonthIndex);

    const displayedDespesas = filteredDespesas.filter(d => {
        if (despesaStatusFilter === 'a_pagar') return d.status === 'A PAGAR';
        if (despesaStatusFilter === 'pagas') return d.status === 'PAGA';
        return true;
    });

    const despesasAPagarCount = filteredDespesas.filter(d => d.status === 'A PAGAR').length;
    const despesasPagasCount = filteredDespesas.filter(d => d.status === 'PAGA').length;

    // Cumulative totals based on filter
    const totalReceitas = filteredReservas.reduce((sum, r) => sum + r.totalAmount, 0);
    const totalEntradasPagas = filteredReservas.reduce((sum, r) => sum + r.downPaymentAmount, 0);
    const totalSaldosPendentes = filteredReservas.reduce((sum, r) => sum + r.pendingBalance, 0);
    const totalDespesas = filteredDespesas.reduce((sum, d) => sum + d.amount, 0);
    const lucroLiquidoAcumulado = totalReceitas - totalDespesas;
    const margemLucro = totalReceitas > 0 ? (lucroLiquidoAcumulado / totalReceitas) * 100 : 0;

    const handleMonthChartClick = (idx: number) => {
        if (selectedMonthIndex === idx) {
            setSelectedMonthIndex(null);
            triggerToast('Filtro removido. Exibindo Balanço Anual Total.');
        } else {
            setSelectedMonthIndex(idx);
            triggerToast(`Filtrando pelo mês de ${MONTH_NAMES_FULL[idx]}!`);
        }
    };

    const handleExportCSV = () => {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Tipo,Hospede/Titulo,Categoria,Valor,Data/Vencimento,Status\n";

        filteredReservas.forEach(r => {
            csvContent += `Receita,"${r.guestName}",Reserva,${r.totalAmount},"${r.checkInDate}",${r.status}\n`;
        });

        filteredDespesas.forEach(d => {
            csvContent += `Despesa,"${d.title}",${d.category},${d.amount},"${d.dueDate}",${d.status}\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `DRE_Solar_Palmeiras_${selectedMonthIndex !== null ? MONTH_NAMES_SHORT[selectedMonthIndex] : 'Anual'}_2026.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        triggerToast("Relatório DRE exportado em CSV!");
    };

    const maxChartValue = Math.max(...monthlyData.map(m => Math.max(m.receitas, m.despesas)), 1000);

    return (
        <div className="space-y-4 md:space-y-6">
            {toastMessage && (
                <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-[#1E293B] text-white px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 text-xs font-medium border border-slate-800 animate-in fade-in">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* MINIMALIST HEADER CONTROLS BAR */}
            <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                    <div className="flex items-center space-x-2.5">
                        <h2 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">DRE & Financeiro</h2>
                        {selectedMonthIndex !== null && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-800 border border-slate-200 rounded-full text-[11px] font-semibold flex items-center space-x-1.5 animate-in fade-in">
                                <span>Mês: {MONTH_NAMES_SHORT[selectedMonthIndex]} / 2026</span>
                                <button onClick={() => setSelectedMonthIndex(null)} className="hover:text-slate-950 font-bold ml-0.5">✕</button>
                            </span>
                        )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-1">
                        Solar das Palmeiras • Demonstrativo do Resultado
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {/* Navigation Sub-Tabs */}
                    <div className="bg-slate-100/70 p-0.5 rounded-lg border border-slate-200/80 flex items-center h-9 overflow-x-auto">
                        <button 
                            onClick={() => setActiveSubTab('balanco')}
                            className={`h-8 px-2.5 rounded-md text-[11px] sm:text-xs transition-all whitespace-nowrap ${
                                activeSubTab === 'balanco' ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-900 font-medium'
                            }`}
                        >
                            Balanço Geral
                        </button>

                        <button 
                            onClick={() => setActiveSubTab('split')}
                            className={`h-8 px-2.5 rounded-md text-[11px] sm:text-xs transition-all whitespace-nowrap flex items-center space-x-1 ${
                                activeSubTab === 'split' ? 'bg-emerald-800 text-white font-bold shadow-2xs' : 'text-emerald-800 hover:text-emerald-950 font-bold'
                            }`}
                        >
                            <span>🤝 Acerto Sócios (Split)</span>
                        </button>

                        <button 
                            onClick={() => setActiveSubTab('dre_detalhado')}
                            className={`h-8 px-2.5 rounded-md text-[11px] sm:text-xs transition-all whitespace-nowrap ${
                                activeSubTab === 'dre_detalhado' ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-900 font-medium'
                            }`}
                        >
                            📊 DRE Detalhado
                        </button>

                        <button 
                            onClick={() => setActiveSubTab('receitas')}
                            className={`h-8 px-2.5 rounded-md text-[11px] sm:text-xs transition-all whitespace-nowrap ${
                                activeSubTab === 'receitas' ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-900 font-medium'
                            }`}
                        >
                            Receitas ({filteredReservas.length})
                        </button>

                        <button 
                            onClick={() => setActiveSubTab('despesas')}
                            className={`h-8 px-2.5 rounded-md text-[11px] sm:text-xs transition-all whitespace-nowrap ${
                                activeSubTab === 'despesas' ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/80' : 'text-slate-500 hover:text-slate-900 font-medium'
                            }`}
                        >
                            Despesas ({filteredDespesas.length})
                        </button>
                    </div>



                    <button 
                        onClick={handleExportCSV}
                        className="h-9 px-3 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-2xs transition-all min-h-[44px]"
                    >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span className="hidden sm:inline">CSV</span>
                    </button>

                    <button 
                        onClick={() => setShowAddDespesaModal(true)}
                        className="h-9 px-3 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg text-xs font-medium flex items-center space-x-1.5 shadow-2xs transition-all min-h-[44px]"
                    >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Nova Despesa</span>
                    </button>
                </div>
            </div>

            {/* CENTRAL DE NOTIFICAÇÕES DE VENCIMENTO (NOTIFICAÇÃO NATIVA NAVEGADOR / PWA) */}
            <DueNotificationsBanner 
                transactions={transactions} 
                onToggleStatus={toggleDespesaStatus} 
                onTriggerToast={triggerToast} 
            />

            {/* ELEGANT SHADED DRE FINANCIAL SUMMARY KPIS (Light Gray Slate-50 Background + Subtle Shadow) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                {/* Total Gross Revenue */}
                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all space-y-2">
                    <div className="flex justify-between items-center text-slate-500 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        <span>Receita Bruta</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white text-[#1E293B] flex items-center justify-center border border-slate-200/80 shadow-2xs">
                            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
                        </div>
                    </div>
                    <h3 className="text-base sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                        {renderMoney(totalReceitas)}
                    </h3>
                    <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60 font-medium flex justify-between">
                        <span>Sinais: {renderMoney(totalEntradasPagas)}</span>
                        <span className="text-amber-700 font-bold">A receber: {renderMoney(totalSaldosPendentes)}</span>
                    </div>
                </div>

                {/* Total Operating Expenses */}
                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all space-y-2">
                    <div className="flex justify-between items-center text-slate-500 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        <span>Despesas</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white text-[#1E293B] flex items-center justify-center border border-slate-200/80 shadow-2xs">
                            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
                        </div>
                    </div>
                    <h3 className="text-base sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                        {renderMoney(totalDespesas)}
                    </h3>
                    <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60 font-medium">
                        {filteredDespesas.length} lançamento(s)
                    </div>
                </div>

                {/* Net Operating Income (Lucro Líquido) */}
                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all space-y-2">
                    <div className="flex justify-between items-center text-slate-500 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        <span>Lucro Líquido</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white text-[#1E293B] flex items-center justify-center border border-slate-200/80 shadow-2xs">
                            <DollarSign className="w-3.5 h-3.5 text-slate-900" />
                        </div>
                    </div>
                    <h3 className={`text-base sm:text-2xl font-extrabold tracking-tight truncate ${lucroLiquidoAcumulado >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
                        {renderMoney(lucroLiquidoAcumulado)}
                    </h3>
                    <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-200/60 font-medium">
                        Margem: {margemLucro.toFixed(1)}%
                    </div>
                </div>

                {/* Property Operational Health */}
                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all space-y-2">
                    <div className="flex justify-between items-center text-slate-500 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                        <span>Saúde Financeira</span>
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white text-[#1E293B] flex items-center justify-center border border-slate-200/80 shadow-2xs">
                            <Building2 className="w-3.5 h-3.5" />
                        </div>
                    </div>
                    <h3 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">Excelente</h3>
                    <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-100 font-medium">
                        Caixa Positivo
                    </div>
                </div>
            </div>

            {/* CLEAN MINIMALIST DRE BAR CHART */}
            <div className="bg-white p-4 sm:p-6 rounded-xl border border-slate-200/60 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                        <h3 className="text-xs sm:text-base font-extrabold text-slate-900 tracking-tight">Balanço Comparativo Mensal (DRE 2026)</h3>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                            Toque no mês desejado para filtrar os lançamentos detalhados.
                        </p>
                    </div>

                    <div className="flex items-center space-x-3 text-[11px] font-bold shrink-0">
                        <div className="flex items-center space-x-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-[#1E293B]"></span>
                            <span className="text-slate-700">Receita</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                            <span className="w-2.5 h-2.5 rounded bg-rose-400"></span>
                            <span className="text-slate-700">Despesa</span>
                        </div>
                    </div>
                </div>

                {/* Bar Chart Container */}
                <div className="pt-4 pb-1 grid grid-cols-12 gap-1.5 sm:gap-4 items-end h-52 sm:h-64">
                    {monthlyData.map((m, idx) => {
                        const receitaHeight = maxChartValue > 0 ? (m.receitas / maxChartValue) * 100 : 0;
                        const despesaHeight = maxChartValue > 0 ? (m.despesas / maxChartValue) * 100 : 0;
                        const isSelected = selectedMonthIndex === idx;

                        return (
                            <div 
                                key={m.shortName} 
                                onClick={() => handleMonthChartClick(idx)}
                                className={`flex flex-col items-center justify-end h-full group cursor-pointer p-0.5 sm:p-1 rounded-lg transition-all ${
                                    isSelected ? 'bg-slate-100/90 border border-slate-300' : 'hover:bg-slate-50'
                                }`}
                                title={`${m.fullName}: Receita R$ ${m.receitas.toFixed(2)} | Despesas R$ ${m.despesas.toFixed(2)}`}
                            >
                                <div className="w-full flex items-end justify-center space-x-0.5 sm:space-x-1 h-full">
                                    <div 
                                        style={{ height: `${Math.max(receitaHeight, 4)}%` }} 
                                        className={`w-2 sm:w-3.5 rounded-t transition-all ${
                                            isSelected ? 'bg-[#1E293B]' : 'bg-[#1E293B] opacity-80 group-hover:opacity-100'
                                        }`}
                                    ></div>
                                    
                                    <div 
                                        style={{ height: `${Math.max(despesaHeight, m.despesas > 0 ? 4 : 0)}%` }} 
                                        className="w-2 sm:w-3.5 bg-rose-400 rounded-t transition-all"
                                    ></div>
                                </div>
                                <span className={`text-[10px] mt-1.5 font-bold ${isSelected ? 'text-[#1E293B] font-extrabold underline' : 'text-slate-500'}`}>
                                    {m.shortName}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ABA SPLIT / ACERTO DE SÓCIOS */}
            {activeSubTab === 'split' && (
                <PartnerSplitDashboard 
                    transactions={transactions} 
                    partners={partners} 
                    onTriggerToast={triggerToast} 
                />
            )}

            {/* ABA DRE DETALHADO */}
            {activeSubTab === 'dre_detalhado' && (
                <div className="bg-white rounded-xl border border-slate-200/80 p-4 sm:p-6 space-y-6 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                                Demonstrativo do Resultado do Exercício (DRE Detalhado)
                            </h3>
                            <p className="text-xs text-slate-500 font-medium">
                                Descritivo contábil completo de receitas, aportes, despesas e retiradas
                            </p>
                        </div>

                        <div className="flex items-center space-x-2">
                            <button
                                type="button"
                                onClick={() => {
                                    const text = `📊 *DRE Financeiro - Solar das Palmeiras*\n` +
                                        `📅 Período: ${selectedMonthIndex !== null ? MONTH_NAMES_FULL[selectedMonthIndex] : 'Anual 2026'}\n\n` +
                                        `🟢 *Receitas de Locação:* R$ ${totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n` +
                                        `🔴 *Despesas Operacionais:* R$ ${totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n` +
                                        `📈 *Lucro Líquido Operacional:* R$ ${(totalReceitas - totalDespesas).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n\n` +
                                        `Relatório gerado pelo Sistema Solar das Palmeiras 🌴`;
                                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                                    triggerToast('DRE preparado para envio no WhatsApp!');
                                }}
                                className="h-9 px-3 bg-[#25D366] hover:bg-emerald-600 text-white rounded-lg font-bold text-xs flex items-center space-x-1.5 shadow-2xs transition-all"
                            >
                                <Send className="w-3.5 h-3.5" />
                                <span>WhatsApp DRE</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="h-9 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-xs flex items-center space-x-1.5 border border-slate-200 transition-all"
                            >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Imprimir / PDF</span>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200/80 flex justify-between items-center">
                            <span className="font-extrabold text-emerald-950 text-xs uppercase tracking-wide">(+) Receita Operacional de Locações</span>
                            <strong className="text-emerald-900 font-extrabold text-sm">R$ {totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                        </div>

                        <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80 flex justify-between items-center">
                            <span className="font-extrabold text-blue-950 text-xs uppercase tracking-wide">(+) Aportes de Capital dos Sócios</span>
                            <strong className="text-blue-900 font-extrabold text-sm">
                                R$ {transactions.filter((t) => t.type === 'APORTE_SOCIO').reduce((s: number, t) => s + t.amount, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </strong>
                        </div>

                        <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-200/80 flex justify-between items-center">
                            <span className="font-extrabold text-rose-950 text-xs uppercase tracking-wide">(-) Despesas Operacionais (Manutenção & Fixas)</span>
                            <strong className="text-rose-900 font-extrabold text-sm">R$ {totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
                        </div>

                        <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/80 flex justify-between items-center">
                            <span className="font-extrabold text-amber-950 text-xs uppercase tracking-wide">(-) Retiradas de Lucro / Pró-Labore</span>
                            <strong className="text-amber-900 font-extrabold text-sm">
                                R$ {transactions.filter((t) => t.type === 'RETIRADA_LUCRO').reduce((s: number, t) => s + t.amount, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </strong>
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-black">
                            <span className="text-slate-900">(=) Lucro Líquido Operacional do Exercício</span>
                            <span className="text-slate-950 text-base">
                                R$ {(totalReceitas - totalDespesas).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* TRANSACTIONS SECTION (DESKTOP TABLES + MOBILE RESPONSIVE CARDS) */}
            <div className="space-y-4">
                {/* SECTION RECEITAS DE LOCAÇÃO */}
                {(activeSubTab === 'balanco' || activeSubTab === 'receitas') && (
                    <div className="bg-white rounded-xl border border-slate-200/60 overflow-hidden space-y-0">
                        <div className="p-3.5 sm:p-4 bg-slate-50/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                            <div className="flex items-center space-x-2">
                                <span className="w-2 h-2 rounded-full bg-[#1E293B]"></span>
                                <h3 className="font-extrabold text-xs text-slate-900 tracking-tight uppercase">
                                    Receitas de Locação ({filteredReservas.length} lançamentos)
                                </h3>
                            </div>
                            <span className="text-xs font-bold text-[#1E293B]">
                                Subtotal: R$ {totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>

                        {/* DESKTOP TABLE VIEW */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-white border-b border-slate-200/80 text-slate-500 text-[10px] font-bold uppercase tracking-wider h-9">
                                    <tr>
                                        <th className="px-4">Status</th>
                                        <th className="px-4">Hóspede</th>
                                        <th className="px-4">Período de Estadia</th>
                                        <th className="px-4">Valor Total (R$)</th>
                                        <th className="px-4">Sinal Recebido</th>
                                        <th className="px-4 text-right">Saldo Pendente</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-800">
                                    {filteredReservas.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="text-center py-6 text-slate-500 font-medium">Nenhuma receita registrada neste período.</td>
                                        </tr>
                                    ) : (
                                        filteredReservas.map(r => (
                                            <tr key={`rec-dt-${r.id}`} className="h-12 hover:bg-slate-50/60 transition-colors">
                                                <td className="px-4">
                                                    <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                                        r.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                                        r.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                                        'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                                    }`}>
                                                        <span>{r.status}</span>
                                                    </span>
                                                </td>
                                                <td className="px-4 font-bold text-slate-900">{r.guestName}</td>
                                                <td className="px-4 text-slate-600 font-medium">{r.checkInDate} ➔ {r.checkOutDate} ({r.nightsCount} noites)</td>
                                                <td className="px-4 font-extrabold text-slate-900">R$ {r.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                <td className="px-4 text-emerald-800 font-bold">R$ {r.downPaymentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                                                <td className="px-4 text-right font-bold text-amber-800">
                                                    R$ {r.pendingBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* MOBILE RESPONSIVE CARDS VIEW */}
                        <div className="md:hidden p-3 space-y-2.5 bg-slate-50/30">
                            {filteredReservas.length === 0 ? (
                                <p className="text-center py-4 text-slate-500 text-xs font-medium">Nenhuma receita neste período.</p>
                            ) : (
                                filteredReservas.map(r => (
                                    <div key={`rec-mb-${r.id}`} className="bg-white p-3.5 rounded-xl border border-slate-200/60 space-y-2">
                                        <div className="flex justify-between items-start gap-2">
                                            <h4 className="font-extrabold text-xs text-slate-900">{r.guestName}</h4>
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                                                r.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                                r.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                                'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                            }`}>
                                                {r.status}
                                            </span>
                                        </div>

                                        <div className="flex justify-between items-center text-[11px] text-slate-600 font-medium">
                                            <span>{r.checkInDate} ➔ {r.checkOutDate}</span>
                                            <span className="font-bold text-slate-800">{r.nightsCount} noites</span>
                                        </div>

                                        <div className="flex justify-between items-center pt-1.5 border-t border-slate-100">
                                            <span className="text-[10px] text-slate-500 font-semibold">Total: <strong className="text-slate-900 text-xs font-bold">R$ {r.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></span>
                                            <span className="text-[10px] text-emerald-800 font-bold">Sinal: R$ {r.downPaymentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {/* SECTION DESPESAS OPERACIONAIS */}
                {(activeSubTab === 'balanco' || activeSubTab === 'despesas') && (
                    <div className="bg-white rounded-xl border border-slate-200/60 overflow-hidden space-y-0">
                        <div className="p-3.5 sm:p-4 bg-slate-50/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <div className="flex items-center space-x-2">
                                    <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                                    <h3 className="font-extrabold text-xs text-slate-900 tracking-tight uppercase">
                                        Despesas Operacionais ({displayedDespesas.length} de {filteredDespesas.length})
                                    </h3>
                                </div>

                                {/* DESPESAS STATUS FILTER PILLS */}
                                <div className="flex items-center space-x-1 p-0.5 bg-slate-200/60 rounded-lg border border-slate-300/60 text-[11px] font-bold">
                                    <button
                                        type="button"
                                        onClick={() => setDespesaStatusFilter('todas')}
                                        className={`px-2.5 h-6 rounded-md transition-all ${
                                            despesaStatusFilter === 'todas'
                                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        Todas ({filteredDespesas.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDespesaStatusFilter('a_pagar')}
                                        className={`px-2.5 h-6 rounded-md transition-all ${
                                            despesaStatusFilter === 'a_pagar'
                                                ? 'bg-rose-800 text-white shadow-2xs'
                                                : 'text-rose-700 hover:text-rose-900 font-extrabold'
                                        }`}
                                    >
                                        🔴 A PAGAR ({despesasAPagarCount})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDespesaStatusFilter('pagas')}
                                        className={`px-2.5 h-6 rounded-md transition-all ${
                                            despesaStatusFilter === 'pagas'
                                                ? 'bg-emerald-800 text-white shadow-2xs'
                                                : 'text-emerald-700 hover:text-emerald-900 font-extrabold'
                                        }`}
                                    >
                                        🟢 PAGAS ({despesasPagasCount})
                                    </button>
                                </div>
                            </div>

                            <span className="text-xs font-bold text-rose-900">
                                Subtotal: R$ {displayedDespesas.reduce((sum: number, d) => sum + d.amount, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                        </div>

                        {/* DESKTOP TABLE VIEW */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-white border-b border-slate-200/80 text-slate-500 text-[10px] font-bold uppercase tracking-wider h-9">
                                    <tr>
                                        <th className="px-4">Status</th>
                                        <th className="px-4">Descrição da Conta</th>
                                        <th className="px-4">Categoria</th>
                                        <th className="px-4">Quem Pagou / Responsável</th>
                                        <th className="px-4">Vencimento</th>
                                        <th className="px-4 text-right">Valor (R$)</th>
                                        <th className="px-4 text-right">Ação</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-800">
                                    {displayedDespesas.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="text-center py-6 text-slate-500 font-medium">Nenhuma despesa encontrada para o filtro selecionado.</td>
                                        </tr>
                                    ) : (
                                        displayedDespesas.map(d => (
                                            <tr key={`desp-dt-${d.id}`} className="h-12 hover:bg-slate-50/60 transition-colors">
                                                <td className="px-4">
                                                    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                                        d.status === 'PAGA' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' : 'bg-[#FEF2F2] text-[#991B1B] border-rose-200/60'
                                                    }`}>
                                                        <span>{d.status}</span>
                                                    </span>
                                                </td>
                                                <td className="px-4 font-bold text-slate-900">{d.title}</td>
                                                <td className="px-4">
                                                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-semibold text-[10px]">{d.category}</span>
                                                </td>
                                                <td className="px-4">
                                                     {d.status === 'PAGA' ? (
                                                         <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center space-x-1 border ${
                                                             (d.paidBy === 'Caixa do Rancho' || d.paidBy === 'rancho')
                                                                 ? 'bg-blue-50 text-blue-900 border-blue-200'
                                                                 : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                                         }`}>
                                                             <span>{(d.paidBy === 'Caixa do Rancho' || d.paidBy === 'rancho') ? '🏡' : '👤'}</span>
                                                             <span>{d.paidBy || 'Tiago Carvalho'}</span>
                                                         </span>
                                                     ) : (
                                                         <span className="text-slate-400 font-medium text-[10px] italic">Aguardando pagamento</span>
                                                     )}
                                                </td>
                                                <td className="px-4 text-slate-600 font-medium">{d.dueDate}</td>
                                                <td className="px-4 text-right font-extrabold text-slate-900">
                                                    {d.amount === 0 ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingDespesa(d)}
                                                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg text-xs font-black transition-all flex items-center space-x-1 ml-auto shadow-2xs animate-pulse"
                                                            title="Clique para informar o valor desta conta no mês"
                                                        >
                                                            <span>✏️</span>
                                                            <span>R$ 0,00 (Informar Valor)</span>
                                                        </button>
                                                    ) : (
                                                        <div className="flex items-center justify-end space-x-1.5">
                                                            <span>{renderMoney(d.amount)}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingDespesa(d)}
                                                                className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 transition-colors"
                                                                title="Editar valor do mês"
                                                            >
                                                                ✏️
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 text-right">
                                                    <div className="flex items-center justify-end space-x-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingDespesa(d)}
                                                            className="h-7 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold border border-slate-200/80 transition-all"
                                                            title="Informar/Editar valor da conta"
                                                        >
                                                            ✏️ Valor
                                                        </button>
                                                        <button 
                                                            onClick={() => {
                                                                toggleDespesaStatus(d.id);
                                                                triggerToast('Status de pagamento da conta atualizado!');
                                                            }}
                                                            className="h-7 px-2.5 bg-[#1E293B] hover:bg-slate-900 text-white rounded text-xs font-bold transition-all shadow-2xs"
                                                        >
                                                            {d.status === 'PAGA' ? 'Marcar Pendente' : 'Marcar Pago'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* MOBILE RESPONSIVE CARDS VIEW */}
                        <div className="md:hidden p-3 space-y-2.5 bg-slate-50/30">
                            {displayedDespesas.length === 0 ? (
                                <p className="text-center py-4 text-slate-500 text-xs font-medium">Nenhuma despesa encontrada para o filtro selecionado.</p>
                            ) : (
                                displayedDespesas.map(d => (
                                    <div key={`desp-mb-${d.id}`} className="bg-white p-3.5 rounded-xl border border-slate-200/60 space-y-2">
                                        <div className="flex justify-between items-start gap-2">
                                            <div>
                                                <h4 className="font-extrabold text-xs text-slate-900">{d.title}</h4>
                                                <div className="flex items-center space-x-1.5 mt-0.5">
                                                    <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600 text-[10px] font-semibold">{d.category}</span>
                                                    {d.status === 'PAGA' && (
                                                        <span className="text-[10px] text-emerald-700 font-bold">Paga por {d.paidBy || 'Caixa'}</span>
                                                    )}
                                                </div>
                                            </div>
                                            {d.amount === 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingDespesa(d)}
                                                    className="px-2 py-1 bg-amber-50 border border-amber-300 text-amber-900 rounded text-[10px] font-black"
                                                >
                                                    ✏️ Informar Valor
                                                </button>
                                            ) : (
                                                <span className="font-black text-sm text-slate-900">{renderMoney(d.amount)}</span>
                                            )}
                                        </div>

                                        <div className="flex justify-between items-center pt-2 border-t border-slate-100 text-xs">
                                            <span className="text-slate-500 font-medium text-[11px]">Vencimento: {d.dueDate}</span>
                                            <div className="flex items-center space-x-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingDespesa(d)}
                                                    className="h-8 px-2 bg-slate-100 text-slate-700 rounded text-xs font-bold border border-slate-200"
                                                >
                                                    ✏️ Valor
                                                </button>
                                                <button 
                                                    onClick={() => {
                                                        toggleDespesaStatus(d.id);
                                                        triggerToast('Status da despesa atualizado!');
                                                    }}
                                                    className="h-8 px-3 bg-[#1E293B] text-white rounded text-xs font-bold shadow-2xs"
                                                >
                                                    {d.status === 'PAGA' ? 'Pendente' : 'Marcar Pago'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL EDITAR VALOR DA CONTA MENSAL ZERADA */}
            <EditExpenseModal
                despesa={editingDespesa}
                onClose={() => setEditingDespesa(null)}
                onSave={(id, amount, paidBy, markAsPaid) => {
                    updateDespesaAmount(id, amount, paidBy);
                    if (markAsPaid) {
                        toggleDespesaStatus(id);
                    }
                    triggerToast('Valor da conta atualizado com sucesso!');
                }}
            />

            {/* MODAL LANÇAMENTO FINANCEIRO AVANÇADO */}
            <TransactionFormModal 
                isOpen={showAddDespesaModal} 
                onClose={() => setShowAddDespesaModal(false)} 
                onSubmit={(txData) => {
                    addTransaction(txData);
                    triggerToast('Lançamento financeiro registrado com sucesso!');
                }}
                partners={partners}
            />
        </div>
    );
};

export default FinanceiroPage;
