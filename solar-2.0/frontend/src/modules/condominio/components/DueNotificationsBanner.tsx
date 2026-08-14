import React, { useEffect, useState, useMemo } from 'react';
import { Bell, AlertTriangle, Clock, Volume2 } from 'lucide-react';
import type { FinancialTransaction } from '../types';

interface DueNotificationsBannerProps {
    transactions: FinancialTransaction[];
    onToggleStatus: (id: string) => void;
    onTriggerToast?: (msg: string) => void;
}

export const DueNotificationsBanner: React.FC<DueNotificationsBannerProps> = ({
    transactions,
    onToggleStatus,
    onTriggerToast
}) => {
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>(() => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            return Notification.permission;
        }
        return 'default';
    });

    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    // Filter unpaid transactions by urgency
    const { dueToday, overdue, dueSoon } = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayTimestamp = today.getTime();

        const todayItems: FinancialTransaction[] = [];
        const overdueItems: FinancialTransaction[] = [];
        const soonItems: FinancialTransaction[] = [];

        transactions.forEach(t => {
            if (t.status === 'PAGA') return;

            const tDate = new Date(t.dueDate + 'T00:00:00');
            if (isNaN(tDate.getTime())) return;

            const diffTime = tDate.getTime() - todayTimestamp;
            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

            if (diffDays === 0) {
                todayItems.push(t);
            } else if (diffDays < 0) {
                overdueItems.push(t);
            } else if (diffDays > 0 && diffDays <= 5) {
                soonItems.push(t);
            }
        });

        return {
            dueToday: todayItems,
            overdue: overdueItems,
            dueSoon: soonItems
        };
    }, [transactions, todayStr]);

    const [notificationHour, setNotificationHour] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('solar_notification_hour') || '07:00';
        }
        return '07:00';
    });

    const handleHourChange = (newHour: string) => {
        setNotificationHour(newHour);
        if (typeof window !== 'undefined') {
            localStorage.setItem('solar_notification_hour', newHour);
        }
        onTriggerToast?.(`⏰ Horário de alerta ajustado para ${newHour} da manhã!`);
    };

    // Agendamento preciso para as 07:00 da manhã no dia do vencimento
    useEffect(() => {
        if (notificationPermission === 'granted' && dueToday.length > 0) {
            const [targetH, targetM] = notificationHour.split(':').map(Number);
            const now = new Date();
            const targetTime = new Date();
            targetTime.setHours(targetH || 7, targetM || 0, 0, 0);

            const delay = targetTime.getTime() - now.getTime();

            const fireNotifications = () => {
                dueToday.forEach(t => {
                    const storageKey = `solar_notified_${t.id}_${todayStr}`;
                    if (!localStorage.getItem(storageKey)) {
                        try {
                            new Notification(`🔔 Vencimento Hoje (${notificationHour}): ${t.title}`, {
                                body: `Valor: R$ ${t.amount.toFixed(2)} - Solar das Palmeiras`,
                                icon: '/favicon.ico'
                            });
                            localStorage.setItem(storageKey, 'true');
                        } catch (e) {
                            console.log('[Notification API] Erro ao emitir notificação nativa:', e);
                        }
                    }
                });
            };

            if (delay > 0) {
                // Se ainda é antes das 07:00 da manhã, agenda exatamente para as 07:00:00
                const timer = setTimeout(fireNotifications, delay);
                return () => clearTimeout(timer);
            } else {
                // Se já passou das 07:00 da manhã do dia atual, envia imediatamente se ainda não notificou
                fireNotifications();
            }
        }
    }, [dueToday, notificationPermission, notificationHour, todayStr]);

    const handleEnableNotifications = async () => {
        if (typeof window !== 'undefined' && 'Notification' in window) {
            const perm = await Notification.requestPermission();
            setNotificationPermission(perm);
            if (perm === 'granted') {
                onTriggerToast?.('🔔 Notificações ativadas! Você receberá o alerta no celular às 07:00 da manhã no dia do vencimento.');
            } else {
                onTriggerToast?.('Aviso de notificações bloqueado no navegador.');
            }
        } else {
            onTriggerToast?.('Seu navegador não suporta a API de Notificações nativa.');
        }
    };

    const totalAlerts = dueToday.length + overdue.length + dueSoon.length;
    if (totalAlerts === 0) return null;

    return (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-rose-500/10 border border-amber-300/80 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0 animate-pulse">
                        <Bell className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                                Central de Notificações de Vencimento
                            </h3>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-black text-[10px]">
                                {totalAlerts} ALERTA(S)
                            </span>
                        </div>
                        
                        {/* CONFIGURAÇÃO DE HORÁRIO 07:00 AM */}
                        <div className="flex items-center space-x-2 mt-1 text-xs text-slate-600 font-medium">
                            <Clock className="w-3.5 h-3.5 text-amber-700" />
                            <span>Alerta no Celular:</span>
                            <select
                                value={notificationHour}
                                onChange={e => handleHourChange(e.target.value)}
                                className="bg-white border border-amber-300 rounded px-1.5 py-0.5 font-bold text-slate-900 outline-none text-[11px]"
                            >
                                <option value="07:00">⏰ 07:00 da manhã (Dia do vencimento)</option>
                                <option value="08:00">⏰ 08:00 da manhã</option>
                                <option value="09:00">⏰ 09:00 da manhã</option>
                            </select>
                        </div>
                    </div>
                </div>

                {notificationPermission !== 'granted' && (
                    <button
                        type="button"
                        onClick={handleEnableNotifications}
                        className="h-8 px-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all shadow-2xs flex items-center space-x-1.5 shrink-0 self-start sm:self-auto"
                    >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Ativar Alerta no Celular</span>
                    </button>
                )}
            </div>

            {/* LISTA DE ALERTAS RELEVANTES */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                {/* VENCENDO HOJE */}
                {dueToday.length > 0 && (
                    <div className="bg-white/90 p-3 rounded-xl border border-rose-200 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-rose-800 font-black text-xs">
                            <span className="flex items-center space-x-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Vence Hoje ({dueToday.length})</span>
                            </span>
                            <span className="px-1.5 py-0.5 bg-rose-100 rounded text-[9px] uppercase">URGENTE</span>
                        </div>
                        {dueToday.map(t => (
                            <div key={`dt-${t.id}`} className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <div>
                                    <strong className="block text-slate-900 font-bold">{t.title}</strong>
                                    <span className="text-[10px] text-slate-500 font-semibold">R$ {t.amount.toFixed(2)}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(t.id)}
                                    className="h-6 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-extrabold transition-all"
                                >
                                    Pagar
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* ATRASADAS */}
                {overdue.length > 0 && (
                    <div className="bg-white/90 p-3 rounded-xl border border-rose-300 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-rose-900 font-black text-xs">
                            <span className="flex items-center space-x-1">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                <span>Contas Atrasadas ({overdue.length})</span>
                            </span>
                        </div>
                        {overdue.map(t => (
                            <div key={`ov-${t.id}`} className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <div>
                                    <strong className="block text-slate-900 font-bold">{t.title}</strong>
                                    <span className="text-[10px] text-rose-600 font-bold">Venceu em {t.dueDate}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(t.id)}
                                    className="h-6 px-2 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-extrabold transition-all"
                                >
                                    Quitar
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* VENCEM EM BREVE */}
                {dueSoon.length > 0 && (
                    <div className="bg-white/90 p-3 rounded-xl border border-amber-200 shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-amber-900 font-black text-xs">
                            <span className="flex items-center space-x-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Vencimento Próximo ({dueSoon.length})</span>
                            </span>
                        </div>
                        {dueSoon.map(t => (
                            <div key={`sn-${t.id}`} className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                                <div>
                                    <strong className="block text-slate-900 font-bold">{t.title}</strong>
                                    <span className="text-[10px] text-amber-700 font-semibold">Vence dia {t.dueDate.slice(-2)}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onToggleStatus(t.id)}
                                    className="h-6 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold border border-slate-200 transition-all"
                                >
                                    Pagar
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
