import React, { useState } from 'react';
import { 
    ChevronLeft, ChevronRight, User, MessageCircle, AlertCircle, ChevronDown, Plus, Edit3, X
} from 'lucide-react';
import { useCondominio, type Reserva } from '../context/CondominioContext';

const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const formatBrazilianPhone = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

export const AgendaPage: React.FC = () => {
    const { reservas, despesas, toggleFaxineiraStatus, updateReserva, addReserva } = useCondominio();

    const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 7, 1)); // Agosto / 2026
    const [selectedReserva, setSelectedReserva] = useState<Reserva | null>(null);
    const [selectedDayInfo, setSelectedDayInfo] = useState<{ day: number; dateFormatted: string; dateIso: string; reservas: Reserva[] } | null>(null);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Edit Guest Modal State
    const [editingReserva, setEditingReserva] = useState<Reserva | null>(null);
    const [editGuestName, setEditGuestName] = useState('');
    const [editGuestPhone, setEditGuestPhone] = useState('');
    const [editDailyRate, setEditDailyRate] = useState(0);
    const [editDownPayment, setEditDownPayment] = useState(0);
    const [editSellerName, setEditSellerName] = useState('');

    // Quick Add Modal State from Free Day Click
    const [quickAddModal, setQuickAddModal] = useState<{ checkInDate: string } | null>(null);
    const [quickGuestName, setQuickGuestName] = useState('');
    const [quickGuestPhone, setQuickGuestPhone] = useState('');
    const [quickDailyRate, setQuickDailyRate] = useState(480);
    const [quickDownPayment, setQuickDownPayment] = useState(650);
    const [quickSellerName, setQuickSellerName] = useState('Tiago C.');

    const triggerToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();

    const prevMonth = () => {
        setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
    };

    const handleMonthSelect = (mIdx: number) => {
        setCurrentDate(new Date(currentYear, mIdx, 1));
    };

    const handleYearSelect = (yVal: number) => {
        setCurrentDate(new Date(yVal, currentMonth, 1));
    };

    // Calculate upcoming 2-day cleaning reminders & pending bill reminders
    const upcoming2DayReservations = reservas.filter(r => {
        return r.month === 7 && r.startDay >= 10 && r.startDay <= 14 && r.faxineiraStatus === 'Pendente';
    });

    const pendingBillsDueSoon = despesas.filter(d => d.status === 'A PAGAR');

    const sendFaxineiraWhatsapp = (guestName: string, checkInDate: string) => {
        const text = `Olá Maria (Faxineira)! Lembrete da limpeza do Solar das Palmeiras para o Check-In do hóspede ${guestName} no dia ${checkInDate} às 12:00. Pode confirmar a disponibilidade?`;
        alert(`[Lembrete de Faxina enviado via WhatsApp]\n\nPara: Maria Limpeza (11 99999-8888)\nMensagem:\n${text}`);
        triggerToast('Lembrete enviado para a faxineira via WhatsApp!');
    };

    // Filter reservations active for the displayed month and year
    const monthReservas = reservas.filter(r => r.month === currentMonth && r.year === currentYear);

    const calendarCells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
        calendarCells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
        calendarCells.push(day);
    }

    const getReservasForDay = (day: number) => {
        return monthReservas.filter(r => day >= r.startDay && day <= r.endDay);
    };

    const handleDayClick = (day: number) => {
        const dayReservas = getReservasForDay(day);
        const dayFormatted = `${String(day).padStart(2, '0')}/${String(currentMonth + 1).padStart(2, '0')}/${currentYear}`;
        const dateIso = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        if (dayReservas.length > 0) {
            setSelectedReserva(dayReservas[0]);
        } else {
            setSelectedDayInfo({
                day,
                dateFormatted: dayFormatted,
                dateIso,
                reservas: []
            });
        }
    };

    const handleOpenEditModal = (res: Reserva) => {
        setEditingReserva(res);
        setEditGuestName(res.guestName);
        setEditGuestPhone(res.guestPhone);
        setEditDailyRate(res.dailyRate);
        setEditDownPayment(res.downPaymentAmount);
        setEditSellerName(res.sellerName);
    };

    const handleSaveReservaEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingReserva) return;

        updateReserva(editingReserva.id, {
            guestName: editGuestName,
            guestPhone: editGuestPhone,
            dailyRate: editDailyRate,
            downPaymentAmount: editDownPayment,
            sellerName: editSellerName
        });

        setSelectedReserva(prev => prev ? {
            ...prev,
            guestName: editGuestName,
            guestPhone: editGuestPhone,
            dailyRate: editDailyRate,
            downPaymentAmount: editDownPayment,
            sellerName: editSellerName
        } : null);

        setEditingReserva(null);
        triggerToast('Reserva atualizada com sucesso!');
    };

    const openRealWhatsapp = (phone: string, guestName: string, checkIn: string, checkOut: string) => {
        const cleanDigits = phone.replace(/\D/g, '');
        const targetPhone = cleanDigits.length >= 10 ? `55${cleanDigits}` : `55${cleanDigits}`;
        const msg = `Olá ${guestName}! Confirmação da sua estadia no Solar das Palmeiras (${checkIn} a ${checkOut}).\n\nRede Wi-Fi: Solar das Palmeiras\nSenha: SolarPalmeiras2026\nCheck-in: 14:00 | Check-out: 12:00.`;
        const url = `https://api.whatsapp.com/send?phone=${targetPhone}&text=${encodeURIComponent(msg)}`;
        window.open(url, '_blank');
        triggerToast(`Abrindo WhatsApp de ${guestName} (${phone})`);
    };

    const handleOpenQuickAddModal = (dateIso: string) => {
        setQuickGuestName('');
        setQuickGuestPhone('');
        setQuickDailyRate(480);
        setQuickDownPayment(650);
        setQuickSellerName('Tiago C.');
        setQuickAddModal({ checkInDate: dateIso });
    };

    const handleQuickAddReserva = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!quickAddModal) return;

        const dIn = new Date(quickAddModal.checkInDate);
        const dOut = new Date(dIn);
        dOut.setDate(dOut.getDate() + 3);

        const checkOutIso = dOut.toISOString().split('T')[0];

        try {
            await addReserva({
                guestName: quickGuestName,
                guestPhone: quickGuestPhone,
                checkIn: quickAddModal.checkInDate,
                checkOut: checkOutIso,
                dailyRate: quickDailyRate,
                downPayment: quickDownPayment,
                sellerName: quickSellerName || 'Tiago C.'
            });

            setQuickAddModal(null);
            setSelectedDayInfo(null);
            triggerToast('Nova reserva agendada para o dia selecionado!');
        } catch (err: any) {
            triggerToast('⚠️ Operação cancelada: Data já reservada!');
        }
    };

    return (
        <div className="space-y-4 md:space-y-6">
            {toastMessage && (
                <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-[#1E293B] text-white px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 text-xs font-medium border border-slate-800 animate-in fade-in">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* OPERATIONAL REMINDER CENTER FOR EMPLOYEES (MINIMALIST) */}
            {(upcoming2DayReservations.length > 0 || pendingBillsDueSoon.length > 0) && (
                <div className="space-y-2">
                    {upcoming2DayReservations.length > 0 && upcoming2DayReservations.map(r => (
                        <div key={`rem-${r.id}`} className="bg-amber-50/90 border border-amber-200/80 rounded-xl p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div className="flex items-start space-x-2.5">
                                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                                <div>
                                    <span className="font-bold text-amber-900">🧹 Faxina Pendente:</span>
                                    <span className="text-amber-800 font-medium ml-1">Check-in de <strong>{r.guestName}</strong> dia 12/08 às 12:00.</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => sendFaxineiraWhatsapp(r.guestName, r.checkInDate)}
                                className="h-8 px-3 bg-amber-800 hover:bg-amber-900 text-white rounded-lg text-xs font-medium flex items-center justify-center space-x-1.5 shrink-0 transition-all min-h-[44px] sm:min-h-0"
                            >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>Avisar Faxineira</span>
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* MINIMALIST AGENDA CONTROLS BAR */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight leading-none">Agenda & Ocupação</h2>
                    <div className="flex items-center space-x-2 text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-1">
                        <span>{MONTH_NAMES[currentMonth]} / {currentYear} • {monthReservas.length} reservas</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-emerald-700 font-bold">🟩 Quitado</span>
                        <span className="text-amber-700 font-bold">🟡 Sinal Pago</span>
                        <span className="text-rose-700 font-bold">🔴 Pendente</span>
                    </div>
                </div>

                <div className="flex items-center space-x-2 text-xs font-semibold">
                    {/* MONTH AND YEAR FILTER */}
                    <div className="flex items-center space-x-2 bg-white px-3 h-9 rounded-lg border border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                        <div className="relative inline-flex items-center">
                            <select 
                                value={currentMonth}
                                onChange={(e) => handleMonthSelect(Number(e.target.value))}
                                className="appearance-none bg-transparent text-slate-800 text-xs font-semibold outline-none cursor-pointer pr-4"
                            >
                                {MONTH_NAMES.map((m, idx) => (
                                    <option key={m} value={idx}>{m}</option>
                                ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 pointer-events-none" />
                        </div>

                        <span className="text-slate-200">|</span>

                        <div className="relative inline-flex items-center">
                            <select 
                                value={currentYear}
                                onChange={(e) => handleYearSelect(Number(e.target.value))}
                                className="appearance-none bg-transparent text-slate-800 text-xs font-semibold outline-none cursor-pointer pr-4"
                            >
                                {[2024, 2025, 2026, 2027, 2028].map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 pointer-events-none" />
                        </div>
                    </div>

                    {/* PREV / TODAY / NEXT BUTTONS */}
                    <button onClick={prevMonth} className="w-9 h-9 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center justify-center transition-all shadow-2xs min-h-[44px] sm:min-h-0">
                        <ChevronLeft className="w-4 h-4" />
                    </button>

                    <button onClick={() => setCurrentDate(new Date(2026, 7, 1))} className="h-9 px-3.5 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg text-xs font-medium shadow-2xs transition-all min-h-[44px] sm:min-h-0">
                        Hoje
                    </button>

                    <button onClick={nextMonth} className="w-9 h-9 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 flex items-center justify-center transition-all shadow-2xs min-h-[44px] sm:min-h-0">
                        <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* MINIMALIST CALENDAR GRID */}
            <div className="bg-white rounded-xl border border-slate-200/60 overflow-hidden shadow-2xs">
                {/* Weekday Row */}
                <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider text-center py-2">
                    {WEEKDAYS.map(day => (
                        <div key={day}>{day}</div>
                    ))}
                </div>

                {/* Day Cells Grid */}
                <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 border-b border-slate-100">
                    {calendarCells.map((day, idx) => {
                        if (day === null) {
                            return <div key={`empty-${idx}`} className="h-20 sm:h-24 bg-slate-50/20"></div>;
                        }

                        const dayReservas = getReservasForDay(day);
                        const isToday = day === 10 && currentMonth === 7 && currentYear === 2026;
                        const isReserved = dayReservas.length > 0;

                        return (
                            <div 
                                key={`day-${day}`} 
                                onClick={() => handleDayClick(day)}
                                className={`h-20 sm:h-24 p-1.5 sm:p-2 flex flex-col justify-between transition-all cursor-pointer group select-none ${
                                    isReserved 
                                        ? 'bg-slate-50/50 hover:bg-slate-100/60' 
                                        : isToday 
                                        ? 'bg-blue-50/20 hover:bg-blue-50/50' 
                                        : 'hover:bg-slate-50/60'
                                }`}
                            >
                                <div className="flex justify-between items-center">
                                    <span className={`text-xs font-bold ${
                                        isToday 
                                            ? 'w-5 h-5 rounded-full bg-[#1E293B] text-white flex items-center justify-center text-[10px]' 
                                            : 'text-slate-700'
                                    }`}>
                                        {day}
                                    </span>

                                    {!isReserved && (
                                        <span className="text-[10px] text-slate-300 opacity-0 group-hover:opacity-100 font-bold transition-opacity">
                                            +
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-1 overflow-y-auto">
                                    {dayReservas.map(res => (
                                        <div 
                                            key={res.id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedReserva(res);
                                            }}
                                            className={`p-1 rounded text-[10px] font-semibold truncate cursor-pointer transition-all border ${
                                                res.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                                res.status === 'Parcialmente Pago' ? 'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60' :
                                                'bg-[#FEF2F2] text-[#991B1B] border-rose-200/60'
                                            }`}
                                        >
                                            <div className="truncate">
                                                {res.guestName.split(' ')[0]}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* MODAL DETALHES DO DIA LIVRE */}
            {selectedDayInfo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Informações do Dia</span>
                                <h3 className="text-base font-extrabold text-slate-900">Dia {selectedDayInfo.dateFormatted}</h3>
                            </div>
                            <button onClick={() => setSelectedDayInfo(null)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 text-center space-y-1">
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200/60 rounded-full text-[10px] font-bold uppercase tracking-wider">
                                Dia Livre • Disponível
                            </span>
                            <p className="text-xs text-slate-600 font-medium pt-1">
                                Não há nenhuma reserva para o dia {selectedDayInfo.dateFormatted}.
                            </p>
                        </div>

                        <div className="space-y-2 pt-1">
                            <button 
                                onClick={() => handleOpenQuickAddModal(selectedDayInfo.dateIso)}
                                className="w-full h-10 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg text-xs font-medium flex items-center justify-center space-x-2 transition-all shadow-2xs min-h-[44px]"
                            >
                                <Plus className="w-4 h-4 stroke-[2.5]" />
                                <span>Criar Reserva Neste Dia</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL DETALHES COMPLETOS DO HÓSPEDE (CLIQUE NO DIA RESERVADO) */}
            {selectedReserva && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/80 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-lg bg-[#1E293B] text-white flex items-center justify-center font-bold text-xs">
                                    <User className="w-4 h-4 text-slate-200" />
                                </div>
                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900 tracking-tight leading-tight">{selectedReserva.guestName}</h3>
                                    <p className="text-xs text-slate-500 font-mono font-medium">{selectedReserva.guestPhone}</p>
                                </div>
                            </div>

                            <button onClick={() => setSelectedReserva(null)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Status Grid */}
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60">
                                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Status do Pagamento</span>
                                <span className={`inline-flex items-center space-x-1 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                    selectedReserva.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                    selectedReserva.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                    'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                }`}>
                                    <span>{selectedReserva.status}</span>
                                </span>
                            </div>

                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60">
                                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Status da Faxina</span>
                                <div className="flex items-center justify-between mt-1">
                                    <span className={`text-xs font-bold ${selectedReserva.faxineiraStatus === 'Contratada' ? 'text-emerald-700' : 'text-amber-800'}`}>
                                        {selectedReserva.faxineiraStatus}
                                    </span>
                                    <button 
                                        onClick={() => {
                                            toggleFaxineiraStatus(selectedReserva.id);
                                            setSelectedReserva({
                                                ...selectedReserva,
                                                faxineiraStatus: selectedReserva.faxineiraStatus === 'Contratada' ? 'Pendente' : 'Contratada'
                                            });
                                            triggerToast('Status da faxineira alternado!');
                                        }} 
                                        className="text-[10px] text-slate-600 underline font-medium hover:text-slate-900"
                                    >
                                        Alternar
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Stay & Financial Details */}
                        <div className="space-y-2 text-xs font-medium text-slate-700">
                            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                <span className="text-slate-500">Período de Estadia:</span>
                                <span className="font-bold text-slate-900">{selectedReserva.checkInDate} ➔ {selectedReserva.checkOutDate} ({selectedReserva.nightsCount} noites)</span>
                            </div>

                            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                <span className="text-slate-500">Valor Total:</span>
                                <span className="font-extrabold text-slate-900 text-sm">R$ {selectedReserva.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                            </div>

                            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                <span className="text-slate-500">Sinal / Entrada Pago:</span>
                                <span className="font-bold text-emerald-800">R$ {selectedReserva.downPaymentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                            </div>

                            <div className="flex justify-between items-center py-2 border-b border-slate-100">
                                <span className="text-slate-500">Saldo Restante a Pagar:</span>
                                <span className="font-bold text-amber-800">R$ {selectedReserva.pendingBalance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                            </div>

                            <div className="flex justify-between items-center py-2">
                                <span className="text-slate-500">Vendedor / Atendente:</span>
                                <span className="font-bold text-slate-900">{selectedReserva.sellerName}</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                            <button 
                                onClick={() => openRealWhatsapp(selectedReserva.guestPhone, selectedReserva.guestName, selectedReserva.checkInDate, selectedReserva.checkOutDate)}
                                className="h-10 bg-[#165B4C] hover:bg-[#0D4337] text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-all min-h-[44px]"
                            >
                                <MessageCircle className="w-4 h-4" />
                                <span>WhatsApp do Hóspede</span>
                            </button>

                            <button 
                                onClick={() => handleOpenEditModal(selectedReserva)}
                                className="h-10 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-all min-h-[44px]"
                            >
                                <Edit3 className="w-4 h-4 text-slate-500" />
                                <span>Editar Reserva</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL RAPIDA CRIAR RESERVA DO DIA */}
            {quickAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-base font-bold text-slate-900">Agendar Reserva Rápida</h3>
                                <p className="text-xs text-slate-500">Check-in: {quickAddModal.checkInDate}</p>
                            </div>
                            <button onClick={() => setQuickAddModal(null)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleQuickAddReserva} className="space-y-3 text-xs font-medium">
                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Nome do Hóspede *</label>
                                <input type="text" required value={quickGuestName} onChange={e => setQuickGuestName(e.target.value)} placeholder="Nome completo do cliente" className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-medium" />
                            </div>

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">WhatsApp *</label>
                                <input type="text" required value={quickGuestPhone} onChange={e => setQuickGuestPhone(formatBrazilianPhone(e.target.value))} maxLength={15} placeholder="(11) 98581-4130" className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-mono outline-none font-medium" />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Diária (R$)</label>
                                    <input type="number" value={quickDailyRate} onChange={e => setQuickDailyRate(Number(e.target.value))} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-bold outline-none" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Sinal (R$)</label>
                                    <input type="number" value={quickDownPayment} onChange={e => setQuickDownPayment(Number(e.target.value))} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-bold outline-none" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Quem fez a reserva *</label>
                                <select 
                                    value={quickSellerName} 
                                    onChange={e => setQuickSellerName(e.target.value)} 
                                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-semibold"
                                >
                                    <option value="Tiago C.">Tiago C.</option>
                                    <option value="Ana Silva">Ana Silva</option>
                                    <option value="Carlos Souza">Carlos Souza</option>
                                    <option value="Bruno Rocha">Bruno Rocha</option>
                                    <option value="Mariana Lima">Mariana Lima</option>
                                    <option value="Venda Direta / Site">Venda Direta / Site</option>
                                </select>
                            </div>

                            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
                                <button type="button" onClick={() => setQuickAddModal(null)} className="h-9 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium min-h-[44px]">Cancelar</button>
                                <button type="submit" className="h-9 px-4 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg font-medium min-h-[44px]">Confirmar Reserva</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL EDITAR RESERVA */}
            {editingReserva && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <h3 className="text-base font-bold text-slate-900">Editar Dados da Reserva</h3>
                            <button onClick={() => setEditingReserva(null)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleSaveReservaEdit} className="space-y-3 text-xs font-medium">
                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Hóspede *</label>
                                <input type="text" required value={editGuestName} onChange={e => setEditGuestName(e.target.value)} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-bold" />
                            </div>

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">WhatsApp *</label>
                                <input type="text" required value={editGuestPhone} onChange={e => setEditGuestPhone(formatBrazilianPhone(e.target.value))} maxLength={15} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-mono outline-none font-bold" />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Diária (R$)</label>
                                    <input type="number" value={editDailyRate} onChange={e => setEditDailyRate(Number(e.target.value))} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-bold outline-none" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Sinal (R$)</label>
                                    <input type="number" value={editDownPayment} onChange={e => setEditDownPayment(Number(e.target.value))} className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-bold outline-none" />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
                                <button type="button" onClick={() => setEditingReserva(null)} className="h-9 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium min-h-[44px]">Cancelar</button>
                                <button type="submit" className="h-9 px-4 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg font-medium min-h-[44px]">Salvar Alterações</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AgendaPage;
