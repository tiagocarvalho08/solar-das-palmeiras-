import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Partner, FinancialTransaction } from '../types';

export const DEFAULT_PARTNERS: Partner[] = [
    { id: 'p-1', name: 'Tiago Carvalho', sharePercentage: 50, pixKey: 'tiago.carvalho@pix.com.br' },
    { id: 'p-2', name: 'Carlos Souza', sharePercentage: 50, pixKey: 'carlos.souza@pix.com.br' }
];

export interface Reserva {
    id: string;
    guestName: string;
    guestPhone: string;
    checkInDate: string;
    checkOutDate: string;
    nightsCount: number;
    dailyRate: number;
    downPaymentAmount: number;
    pendingBalance: number;
    totalAmount: number;
    sellerName: string;
    status: 'Quitado' | 'Parcialmente Pago' | 'Pendente';
    monthGroup: string;
    month: number; // 0-indexed (0=Jan, 11=Dez)
    year: number;
    startDay: number;
    endDay: number;
    isPast?: boolean;
    faxineiraStatus?: 'Pendente' | 'Contratada';
}

export interface Despesa {
    id: string;
    title: string;
    category: string;
    amount: number;
    dueDate: string;
    status: 'PAGA' | 'A PAGAR';
    propertyName: string;
    paidBy?: string;
    isUrgent?: boolean;
}

interface CondominioContextType {
    reservas: Reserva[];
    despesas: Despesa[];
    transactions: FinancialTransaction[];
    partners: Partner[];
    isLoadingDatabase: boolean;
    addReserva: (newRes: {
        guestName: string;
        guestPhone: string;
        checkIn: string;
        checkOut: string;
        dailyRate: number;
        downPayment: number;
        sellerName: string;
    }) => Promise<void>;
    updateReserva: (id: string, updatedFields: Partial<Reserva>) => Promise<void>;
    addDespesa: (newDesp: {
        title: string;
        category: string;
        amount: number;
        dueDate: string;
        status: 'PAGA' | 'A PAGAR';
        isUrgent?: boolean;
        paidBy?: string;
    }) => Promise<void>;
    addTransaction: (newTx: Omit<FinancialTransaction, 'id' | 'createdAt'> & { totalInstallments?: number }) => Promise<void>;
    toggleDespesaStatus: (id: string) => void;
    updateDespesaAmount: (id: string, amount: number, paidBy?: string) => void;
    toggleFaxineiraStatus: (id: string) => void;
    deleteReserva: (id: string) => void;
    deleteDespesa: (id: string) => void;
}

const MONTH_NAMES_PT = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const LOCAL_STORAGE_KEY_RESERVAS = 'solar_condominio_reservas_v100';
const LOCAL_STORAGE_KEY_DESPESAS = 'solar_condominio_despesas_v100';

const DEFAULT_FIXED_TRANSACTIONS: FinancialTransaction[] = [
    {
        id: 'fix-1',
        title: 'Taxa de Condomínio',
        type: 'DESPESA_OPERACIONAL',
        category: 'Contas Fixas',
        amount: 0.00,
        dueDate: '2026-08-10',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-2',
        title: 'Internet Fibra Óptica',
        type: 'DESPESA_OPERACIONAL',
        category: 'Contas Fixas',
        amount: 0.00,
        dueDate: '2026-08-26',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-3',
        title: 'Manutenção Piscineiro',
        type: 'DESPESA_OPERACIONAL',
        category: 'Manutenção',
        amount: 0.00,
        dueDate: '2026-08-10',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-4',
        title: 'Manutenção Jardineiro',
        type: 'DESPESA_OPERACIONAL',
        category: 'Manutenção',
        amount: 0.00,
        dueDate: '2026-08-15',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-5',
        title: 'Serviço de Faxineira (Por demanda)',
        type: 'DESPESA_OPERACIONAL',
        category: 'Limpeza',
        amount: 0.00,
        dueDate: '2026-08-30',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        notes: 'Sem data fixa (A combinar conforme reservas)',
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-6',
        title: 'Conta de Energia Elétrica (Enel)',
        type: 'DESPESA_OPERACIONAL',
        category: 'Contas Fixas',
        amount: 0.00,
        dueDate: '2026-08-21',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        createdAt: new Date().toISOString()
    },
    {
        id: 'fix-7',
        title: 'Check-in / Check-out (Taxa Hóspede)',
        type: 'DESPESA_OPERACIONAL',
        category: 'Manutenção',
        amount: 0.00,
        dueDate: '2026-08-30',
        status: 'A PAGAR',
        propertyName: 'Solar das Palmeiras',
        paidByPartnerName: 'Caixa do Rancho',
        paidByPartnerId: 'rancho',
        recurrence: { isRecurrent: true, frequency: 'MENSAL' },
        notes: 'Sem data fixa (Por demanda de reserva)',
        createdAt: new Date().toISOString()
    }
];

const DEFAULT_FIXED_DESPESAS: Despesa[] = DEFAULT_FIXED_TRANSACTIONS.map(t => ({
    id: t.id,
    title: t.title,
    category: t.category,
    amount: t.amount,
    dueDate: t.dueDate,
    status: t.status,
    propertyName: t.propertyName,
    paidBy: t.paidByPartnerName
}));

const CondominioContext = createContext<CondominioContextType | undefined>(undefined);

export const CondominioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [reservas, setReservas] = useState<Reserva[]>(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem(LOCAL_STORAGE_KEY_RESERVAS);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                }
            } catch (e) {
                console.log('[CondominioContext] Erro ao carregar reservas do localStorage:', e);
            }
        }
        return [];
    });

    const [despesas, setDespesas] = useState<Despesa[]>(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem(LOCAL_STORAGE_KEY_DESPESAS);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        return parsed;
                    }
                }
            } catch (e) {
                console.log('[CondominioContext] Erro ao carregar despesas do localStorage:', e);
            }
        }
        return DEFAULT_FIXED_DESPESAS;
    });

    const [transactions, setTransactions] = useState<FinancialTransaction[]>(DEFAULT_FIXED_TRANSACTIONS);
    const [isLoadingDatabase, setIsLoadingDatabase] = useState<boolean>(false);

    // Salva alterações no localStorage automaticamente sempre que reservas ou despesas forem modificadas
    useEffect(() => {
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY_RESERVAS, JSON.stringify(reservas));
        } catch (e) {}
    }, [reservas]);

    useEffect(() => {
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY_DESPESAS, JSON.stringify(despesas));
        } catch (e) {}
    }, [despesas]);

    // Sincroniza com servidor remoto / banco de dados quando disponível, mantendo fallback de persistência
    useEffect(() => {
        const fetchDatabaseData = async () => {
            setIsLoadingDatabase(true);
            try {
                const [resResponse, despResponse] = await Promise.all([
                    fetch('/api/v1/condominio/reservas'),
                    fetch('/api/v1/condominio/financeiro/despesas')
                ]);

                if (resResponse.ok) {
                    const dbReservas = await resResponse.json();
                    if (Array.isArray(dbReservas) && dbReservas.length > 0) {
                        setReservas(dbReservas);
                    }
                }

                if (despResponse.ok) {
                    const dbDespesas = await despResponse.json();
                    if (Array.isArray(dbDespesas) && dbDespesas.length > 0) {
                        setDespesas(dbDespesas);
                    }
                }
            } catch (err) {
                console.log('[CondominioContext] Conectado com persistência local e retaguarda em nuvem:', err);
            } finally {
                setIsLoadingDatabase(false);
            }
        };

        fetchDatabaseData();
    }, []);

    const addReserva = async (newRes: {
        guestName: string;
        guestPhone: string;
        checkIn: string;
        checkOut: string;
        dailyRate: number;
        downPayment: number;
        sellerName: string;
    }) => {
        const dIn = new Date(newRes.checkIn);
        const dOut = new Date(newRes.checkOut);

        const monthIdx = dIn.getMonth();
        const yearVal = dIn.getFullYear();
        const startDay = dIn.getDate();
        const endDay = dOut.getDate();

        // DOUBLE BOOKING PREVENTION: Bloqueia e avisa se tentar reservar datas sobrepostas
        const overlappingReserva = reservas.find(r => {
            if (r.year === yearVal && r.month === monthIdx) {
                return Math.max(r.startDay, startDay) <= Math.min(r.endDay, endDay);
            }
            return false;
        });

        if (overlappingReserva) {
            const errorMsg = `🚫 BLOQUEIO DE DATA: As datas selecionadas (${newRes.checkIn} a ${newRes.checkOut}) já estão reservadas para ${overlappingReserva.guestName} (${overlappingReserva.checkInDate} a ${overlappingReserva.checkOutDate}).`;
            alert(errorMsg);
            throw new Error(errorMsg);
        }

        const diffTime = Math.abs(dOut.getTime() - dIn.getTime());
        const nightsCount = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

        const cleaningFee = 150;
        const totalAmount = (nightsCount * newRes.dailyRate) + cleaningFee;
        const pendingBalance = Math.max(0, totalAmount - newRes.downPayment);

        let status: 'Quitado' | 'Parcialmente Pago' | 'Pendente' = 'Pendente';
        if (pendingBalance === 0) {
            status = 'Quitado';
        } else if (newRes.downPayment > 0) {
            status = 'Parcialmente Pago';
        }

        const monthGroup = `${MONTH_NAMES_PT[monthIdx]} / ${yearVal}`;

        const dInFormatted = `${String(dIn.getDate()).padStart(2, '0')}/${String(dIn.getMonth() + 1).padStart(2, '0')}/${dIn.getFullYear()}`;
        const dOutFormatted = `${String(dOut.getDate()).padStart(2, '0')}/${String(dOut.getMonth() + 1).padStart(2, '0')}/${dOut.getFullYear()}`;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const isPast = dIn < today;

        const createdReserva: Reserva = {
            id: `res-${Date.now()}`,
            guestName: newRes.guestName,
            guestPhone: newRes.guestPhone,
            checkInDate: dInFormatted,
            checkOutDate: dOutFormatted,
            nightsCount,
            dailyRate: newRes.dailyRate,
            downPaymentAmount: newRes.downPayment,
            pendingBalance,
            totalAmount,
            sellerName: newRes.sellerName,
            status,
            monthGroup,
            month: monthIdx,
            year: yearVal,
            startDay: dIn.getDate(),
            endDay: dOut.getDate(),
            isPast,
            faxineiraStatus: 'Pendente'
        };

        setReservas(prev => [createdReserva, ...prev]);

        try {
            await fetch('/api/v1/condominio/reservas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(createdReserva)
            });
        } catch (err) {
            console.log('[CondominioContext] Salvo no banco local de estado:', err);
        }
    };

    const updateReserva = async (id: string, updatedFields: Partial<Reserva>) => {
        let payloadToSend: Partial<Reserva> = { ...updatedFields };

        setReservas(prev => prev.map(r => {
            if (r.id === id) {
                const merged: Reserva = { ...r, ...updatedFields };

                // Recalculate financial fields if dailyRate or downPayment changed
                if (updatedFields.dailyRate !== undefined || updatedFields.downPaymentAmount !== undefined) {
                    const cleaningFee = 150;
                    merged.totalAmount = (merged.nightsCount * merged.dailyRate) + cleaningFee;
                    merged.pendingBalance = Math.max(0, merged.totalAmount - merged.downPaymentAmount);

                    if (merged.pendingBalance === 0) {
                        merged.status = 'Quitado';
                    } else if (merged.downPaymentAmount > 0) {
                        merged.status = 'Parcialmente Pago';
                    } else {
                        merged.status = 'Pendente';
                    }
                }
                payloadToSend = merged;
                return merged;
            }
            return r;
        }));

        try {
            await fetch(`/api/v1/condominio/reservas/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payloadToSend)
            });
        } catch (err) {
            console.log('[CondominioContext] Atualização sincronizada no estado local e banco:', err);
        }
    };

    const addDespesa = async (newDesp: {
        title: string;
        category: string;
        amount: number;
        dueDate: string;
        status: 'PAGA' | 'A PAGAR';
        isUrgent?: boolean;
        paidBy?: string;
    }) => {
        const createdDespesa: Despesa = {
            id: `desp-${Date.now()}`,
            title: newDesp.title,
            category: newDesp.category,
            amount: newDesp.amount,
            dueDate: newDesp.dueDate,
            status: newDesp.status,
            propertyName: 'Solar das Palmeiras',
            isUrgent: newDesp.isUrgent,
            paidBy: newDesp.paidBy
        };

        setDespesas(prev => [createdDespesa, ...prev]);

        try {
            await fetch('/api/v1/condominio/financeiro/despesas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(createdDespesa)
            });
        } catch (err) {
            console.log('[CondominioContext] Despesa registrada no estado local:', err);
        }
    };

    const toggleDespesaStatus = (id: string) => {
        setDespesas(prev => prev.map(d => {
            if (d.id === id) {
                const nextStatus: 'PAGA' | 'A PAGAR' = d.status === 'PAGA' ? 'A PAGAR' : 'PAGA';
                const updated: Despesa = {
                    ...d,
                    status: nextStatus,
                    paidBy: nextStatus === 'PAGA' ? 'Tiago Carvalho' : undefined
                };

                fetch(`/api/v1/condominio/financeiro/despesas/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updated)
                }).catch(() => {});

                return updated;
            }
            return d;
        }));
    };

    const toggleFaxineiraStatus = (id: string) => {
        setReservas(prev => prev.map(r => {
            if (r.id === id) {
                const nextFaxineiraStatus: 'Pendente' | 'Contratada' = r.faxineiraStatus === 'Contratada' ? 'Pendente' : 'Contratada';
                const updatedRes: Reserva = {
                    ...r,
                    faxineiraStatus: nextFaxineiraStatus
                };

                fetch(`/api/v1/condominio/reservas/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedRes)
                }).catch(() => {});

                return updatedRes;
            }
            return r;
        }));
    };

    // Empty initial state for transactions

    const addTransaction = async (newTxData: Omit<FinancialTransaction, 'id' | 'createdAt'> & { totalInstallments?: number }) => {
        const totalInst = newTxData.totalInstallments || 1;
        const newItems: FinancialTransaction[] = [];

        if (totalInst > 1) {
            const installmentAmount = newTxData.amount / totalInst;
            const parentId = `tx-parent-${Date.now()}`;

            for (let i = 1; i <= totalInst; i++) {
                const baseDate = new Date(newTxData.dueDate);
                baseDate.setMonth(baseDate.getMonth() + (i - 1));
                const dateStr = baseDate.toISOString().split('T')[0];

                newItems.push({
                    ...newTxData,
                    id: `${parentId}-inst-${i}`,
                    title: `${newTxData.title} (${i}/${totalInst})`,
                    amount: installmentAmount,
                    dueDate: dateStr,
                    installment: {
                        isInstallment: true,
                        totalInstallments: totalInst,
                        currentInstallment: i,
                        parentTransactionId: parentId
                    },
                    createdAt: new Date().toISOString()
                });
            }
        } else {
            newItems.push({
                ...newTxData,
                id: `tx-${Date.now()}`,
                createdAt: new Date().toISOString()
            });
        }

        setTransactions(prev => [...newItems, ...prev]);

        newItems.forEach(item => {
            if (item.type === 'DESPESA_OPERACIONAL') {
                setDespesas(prev => [{
                    id: item.id,
                    title: item.title,
                    category: item.category,
                    amount: item.amount,
                    dueDate: item.dueDate,
                    status: item.status,
                    propertyName: item.propertyName,
                    paidBy: item.paidByPartnerName
                }, ...prev]);
            }
        });
    };

    const deleteReserva = (id: string) => {
        setReservas(prev => prev.filter(r => r.id !== id));
        fetch(`/api/v1/condominio/reservas/${id}`, { method: 'DELETE' }).catch(() => {});
    };

    const deleteDespesa = (id: string) => {
        setDespesas(prev => prev.filter(d => d.id !== id));
        fetch(`/api/v1/condominio/financeiro/despesas/${id}`, { method: 'DELETE' }).catch(() => {});
    };

    const updateDespesaAmount = (id: string, amount: number, paidBy?: string) => {
        setDespesas(prev => prev.map(d => {
            if (d.id === id) {
                return {
                    ...d,
                    amount,
                    paidBy: paidBy || d.paidBy
                };
            }
            return d;
        }));

        setTransactions(prev => prev.map(t => {
            if (t.id === id) {
                return {
                    ...t,
                    amount,
                    paidByPartnerName: paidBy || t.paidByPartnerName
                };
            }
            return t;
        }));
    };

    return (
        <CondominioContext.Provider value={{
            reservas,
            despesas,
            transactions,
            partners: DEFAULT_PARTNERS,
            isLoadingDatabase,
            addReserva,
            updateReserva,
            addDespesa,
            addTransaction,
            toggleDespesaStatus,
            updateDespesaAmount,
            toggleFaxineiraStatus,
            deleteReserva,
            deleteDespesa
        }}>
            {children}
        </CondominioContext.Provider>
    );
};

export const useCondominio = () => {
    const context = useContext(CondominioContext);
    if (!context) {
        throw new Error('useCondominio deve ser usado dentro de um CondominioProvider');
    }
    return context;
};
