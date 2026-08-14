// Types para a Gestão Financeira Avançada do Rancho / Solar das Palmeiras

export type TransactionType = 
    | 'RECEITA_OPERACIONAL'  // Entradas vindas de reservas/locações
    | 'APORTE_SOCIO'         // Entrada de capital dos sócios
    | 'DESPESA_OPERACIONAL'  // Manutenção, contas fixas, insumos
    | 'RETIRADA_LUCRO';      // Saída de capital para sócios (Distribuição de lucro)

export type RecurrenceFrequency = 'SEMANAL' | 'QUINZENAL' | 'MENSAL' | 'ANUAL';

export interface RecurrenceConfig {
    isRecurrent: boolean;
    frequency: RecurrenceFrequency;
    endDate?: string;
}

export interface InstallmentConfig {
    isInstallment: boolean;
    totalInstallments: number;       // ex: 3x, 6x, 12x
    currentInstallment?: number;     // ex: 1 de 3
    parentTransactionId?: string;    // ID pai se for parcela gerada
}

export interface Partner {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    pixKey?: string;
    sharePercentage: number; // ex: 50 (%)
    avatarUrl?: string;
}

export interface FinancialTransaction {
    id: string;
    title: string;
    type: TransactionType;
    category: string;
    amount: number;
    dueDate: string; // YYYY-MM-DD ou DD/MM/YYYY
    status: 'PAGA' | 'A PAGAR';
    propertyName: string;
    paidByPartnerId?: string;   // ID do sócio que pagou / aportou
    paidByPartnerName?: string; // Nome do sócio pagador
    targetPartnerId?: string;   // Sócio destino (se for retirada de lucro)
    targetPartnerName?: string;
    recurrence?: RecurrenceConfig;
    installment?: InstallmentConfig;
    notes?: string;
    createdAt: string;
}

export interface PartnerBalance {
    partnerId: string;
    partnerName: string;
    sharePercentage: number;
    totalExpensesPaid: number;   // Quanto este sócio pagou do próprio bolso em despesas
    totalAportes: number;        // Quanto este sócio aportou em dinheiro
    totalRetiradas: number;      // Quanto este sócio retirou de lucro
    totalInvestedNet: number;    // Despesas + Aportes
    fairShareExpenses: number;   // Quanto deveria ter pago proporcionalmente (Total Despesas * sharePercentage)
    netBalance: number;          // Saldo final (+ a receber, - a pagar para equilibrar)
    pixKey?: string;
}

export interface SettlementTransfer {
    id: string;
    fromPartnerId: string;
    fromPartnerName: string;
    toPartnerId: string;
    toPartnerName: string;
    amount: number;
    pixKey?: string;
}

export interface DRESummary {
    receitasOperacionais: number;
    aportesSocios: number;
    despesasOperacionais: number;
    retiradasLucro: number;
    lucroOperacionalLiquido: number;
    saldoCaixaDisponivel: number;
    totalLancamentosCount: number;
}

export type TimeFilterPeriod = 'QUINZENAL' | 'MENSAL' | 'TRIMESTRAL' | 'PERSONALIZADO';
