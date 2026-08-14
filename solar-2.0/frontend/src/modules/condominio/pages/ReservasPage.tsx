import React, { useState } from 'react';
import { 
    Calendar, Users, DollarSign, Search, Table, Grid, Layers, Plus,
    Trash2, X, ChevronDown, ChevronRight, Filter, ExternalLink, Send, Edit3, Building2, AlertTriangle
} from 'lucide-react';
import { useCondominio, type Reserva } from '../context/CondominioContext';

const MONTH_OPTIONS = [
    'Todos os Meses', 'Dezembro', 'Novembro', 'Outubro', 'Setembro', 'Agosto', 'Julho', 
    'Junho', 'Maio', 'Abril', 'Março', 'Fevereiro', 'Janeiro'
];

const YEAR_OPTIONS = ['Todos os Anos', '2028', '2027', '2026', '2025', '2024'];

const MONTH_RANK: Record<string, number> = {
    'Dezembro': 12, 'Novembro': 11, 'Outubro': 10, 'Setembro': 9, 'Agosto': 8, 'Julho': 7,
    'Junho': 6, 'Maio': 5, 'Abril': 4, 'Março': 3, 'Fevereiro': 2, 'Janeiro': 1
};

const formatBrazilianPhone = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

export const ReservasPage: React.FC = () => {
    const { reservas, addReserva, updateReserva, deleteReserva } = useCondominio();

    const [statusScopeFilter, setStatusScopeFilter] = useState<'proximas' | 'historico' | 'todas'>('proximas');
    const [viewMode, setViewMode] = useState<'tabela' | 'cards'>('tabela');
    const [isGroupedByMonth, setIsGroupedByMonth] = useState<boolean>(true);
    const [selectedMonthFilter, setSelectedMonthFilter] = useState<string>('Todos os Meses');
    const [selectedYearFilter, setSelectedYearFilter] = useState<string>('Todos os Anos');
    const [searchTerm, setSearchTerm] = useState('');
    const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});
    const [showModal, setShowModal] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // Form Add States
    const [formGuestName, setFormGuestName] = useState('');
    const [formGuestPhone, setFormGuestPhone] = useState('');
    const [formCheckIn, setFormCheckIn] = useState('2026-08-15');
    const [formCheckOut, setFormCheckOut] = useState('2026-08-18');
    const [formDailyRate, setFormDailyRate] = useState(480);
    const [formDownPayment, setFormDownPayment] = useState(650);
    const [formSellerName, setFormSellerName] = useState('Tiago C.');

    // Editing Customer/Reserva State
    const [editingReserva, setEditingReserva] = useState<Reserva | null>(null);
    const [editGuestName, setEditGuestName] = useState('');
    const [editGuestPhone, setEditGuestPhone] = useState('');
    const [editDailyRate, setEditDailyRate] = useState(0);
    const [editDownPayment, setEditDownPayment] = useState(0);
    const [editSellerName, setEditSellerName] = useState('');

    // Interactive WhatsApp Web Test Device Modal State
    const [showWhatsappWebTestModal, setShowWhatsappWebTestModal] = useState<{
        phone: string;
        text: string;
        guestName: string;
        pdfUrl?: string;
        pdfName?: string;
    } | null>(null);

    const triggerToast = (msg: string) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), 3000);
    };

    const isPastDateSelected = () => {
        if (!formCheckIn) return false;
        const dIn = new Date(formCheckIn);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return dIn < today;
    };

    const isPast = isPastDateSelected();

    const handleCreateReserva = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            await addReserva({
                guestName: formGuestName,
                guestPhone: formGuestPhone,
                checkIn: formCheckIn,
                checkOut: formCheckOut,
                dailyRate: formDailyRate,
                downPayment: formDownPayment,
                sellerName: formSellerName || 'Tiago C.'
            });

            setShowModal(false);
            triggerToast(isPast ? 'Reserva retroativa cadastrada no histórico!' : 'Reserva criada com sucesso!');
        } catch (err: any) {
            triggerToast('⚠️ Operação cancelada: Data já reservada!');
        }
    };

    const handleOpenEditReservaModal = (res: Reserva) => {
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

        setEditingReserva(null);
        triggerToast('Dados do cliente e da reserva atualizados!');
    };

    const openRealWhatsappWeb = (phone: string, text: string) => {
        const cleanDigits = phone.replace(/\D/g, '');
        const targetPhone = cleanDigits.length <= 11 ? `55${cleanDigits}` : cleanDigits;
        const encodedText = encodeURIComponent(text);
        window.open(`https://wa.me/${targetPhone}?text=${encodedText}`, '_blank');
        triggerToast(`Abrindo WhatsApp de ${phone}`);
    };

    const openSimulatedWhatsappTestModal = (guestName: string, phone: string, text: string, pdfUrl?: string, pdfName?: string) => {
        setShowWhatsappWebTestModal({
            guestName,
            phone,
            text,
            pdfUrl,
            pdfName
        });
    };

    const sendContractPdfWhatsappMsgForReserva = (res: Reserva) => {
        const pdfUrl = `${window.location.origin}/docs/Modelo_Contrato_Solar_das_Palmeiras.pdf`;
        const text = `Olá ${res.guestName}! Segue em anexo o PDF do seu Contrato de Locação por Temporada. Por favor, responda "CONCORDO" para confirmar.`;
        openSimulatedWhatsappTestModal(res.guestName, res.guestPhone, text, pdfUrl, 'Contrato_Locacao_Solar_das_Palmeiras.pdf');
    };

    const sendBoasVindasPdfWhatsappMsgForReserva = (res: Reserva) => {
        const driveLink = (typeof window !== 'undefined' ? localStorage.getItem('solar_boas_vindas_pdf_url') : null) || 'https://drive.google.com/file/d/1oaG9xvYEZwlzYTX5EySWqeGQ1jgg98NC/view?usp=sharing';
        const text = `Olá ${res.guestName}! Faltam 3 dias para o seu check-in. Segue o PDF de Boas-Vindas em anexo:\n${driveLink}`;
        openSimulatedWhatsappTestModal(res.guestName, res.guestPhone, text, driveLink, 'Solar das Palmeiras - Guia de boas vindas.pdf');
    };

    const handleShareNativePdf = (modalData: { phone: string; text: string; guestName: string; pdfUrl?: string; pdfName?: string }) => {
        openRealWhatsappWeb(modalData.phone, modalData.text);
    };

    const getReservaCheckInDate = (r: Reserva): Date => {
        const parts = r.checkInDate.split('/');
        if (parts.length === 3) {
            return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
        }
        return new Date(r.year, r.month, r.startDay);
    };

    const isReservaProxima30Dias = (r: Reserva): boolean => {
        if (r.isPast) return false;
        const dCheckIn = getReservaCheckInDate(r);
        dCheckIn.setHours(0, 0, 0, 0);

        const baseDate = new Date();
        if (baseDate.getFullYear() < 2026) {
            baseDate.setFullYear(2026, 7, 11);
        }
        baseDate.setHours(0, 0, 0, 0);

        const in30Days = new Date(baseDate);
        in30Days.setDate(in30Days.getDate() + 30);

        return dCheckIn >= baseDate && dCheckIn <= in30Days;
    };

    const proximasReservasCount = reservas.filter(r => isReservaProxima30Dias(r)).length;
    const historicoReservasCount = reservas.filter(r => r.isPast).length;

    const filteredReservas = reservas.filter(r => {
        const matchesSearch = r.guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.guestPhone.includes(searchTerm) ||
            r.sellerName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesMonth = selectedMonthFilter === 'Todos os Meses' || r.monthGroup.startsWith(selectedMonthFilter);
        const matchesYear = selectedYearFilter === 'Todos os Anos' || r.monthGroup.endsWith(selectedYearFilter);

        const matchesScope = 
            statusScopeFilter === 'todas' ? true :
            statusScopeFilter === 'proximas' ? isReservaProxima30Dias(r) :
            r.isPast;

        return matchesSearch && matchesMonth && matchesYear && matchesScope;
    });

    const groupedReservas = filteredReservas.reduce<Record<string, Reserva[]>>((acc, res) => {
        const key = res.monthGroup || 'Outros / 2026';
        if (!acc[key]) acc[key] = [];
        acc[key].push(res);
        return acc;
    }, {});

    const sortedGroupEntries = Object.entries(groupedReservas).sort(([keyA], [keyB]) => {
        const nameA = keyA.split(' / ')[0];
        const nameB = keyB.split(' / ')[0];
        const rankA = MONTH_RANK[nameA] || 0;
        const rankB = MONTH_RANK[nameB] || 0;
        return rankB - rankA;
    });

    const toggleMonthCollapse = (mGroup: string) => {
        setCollapsedMonths(prev => ({ ...prev, [mGroup]: !prev[mGroup] }));
    };

    const totalGrossRevenue = reservas.reduce((sum, r) => sum + r.totalAmount, 0);

    return (
        <div className="space-y-4 md:space-y-6 bg-white min-h-screen">
            {toastMessage && (
                <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-[#1E293B] text-white px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 text-xs font-medium border border-slate-800 animate-in fade-in">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* ELEGANT SHADED KPI CARDS (Light Gray Slate-50 Background + Subtle Shadow) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                <div 
                    onClick={() => setStatusScopeFilter('proximas')}
                    className={`p-3.5 sm:p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                        statusScopeFilter === 'proximas'
                            ? 'bg-emerald-50/80 border-emerald-300 shadow-xs ring-1 ring-emerald-300'
                            : 'bg-slate-50/80 hover:bg-slate-100/70 border-slate-200/80 shadow-xs'
                    }`}
                >
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-[9px] sm:text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Reservas Próximas</span>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 leading-none">{proximasReservasCount}</h3>
                        </div>
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-white text-emerald-700 border border-emerald-200 shadow-2xs flex items-center justify-center shrink-0">
                            <Calendar className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                    </div>
                    <div className="pt-1.5 border-t border-emerald-200/60 text-[10px] text-emerald-700 font-bold">
                        Ainda vão acontecer
                    </div>
                </div>

                <div 
                    onClick={() => setStatusScopeFilter('historico')}
                    className={`p-3.5 sm:p-5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                        statusScopeFilter === 'historico'
                            ? 'bg-slate-200/80 border-slate-400 shadow-xs ring-1 ring-slate-400'
                            : 'bg-slate-50/80 hover:bg-slate-100/70 border-slate-200/80 shadow-xs'
                    }`}
                >
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Histórico (Passadas)</span>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 leading-none">{historicoReservasCount}</h3>
                        </div>
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-white text-slate-700 border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                            <Users className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200/60 text-[10px] text-slate-600 font-medium">
                        Estadias concluídas
                    </div>
                </div>

                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between space-y-2">
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Faturamento Geral</span>
                            <h3 className="text-base sm:text-2xl font-extrabold text-slate-900 mt-0.5 leading-none truncate">R$ {totalGrossRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}</h3>
                        </div>
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-white text-[#1E293B] border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                            <DollarSign className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200/60 text-[10px] text-slate-600 font-medium">
                        Faturamento Bruto Total
                    </div>
                </div>

                <div className="bg-slate-50/80 hover:bg-slate-100/70 p-3.5 sm:p-5 rounded-xl border border-slate-200/80 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between space-y-2">
                    <div className="flex justify-between items-start">
                        <div>
                            <span className="text-[9px] sm:text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Geral</span>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5 leading-none truncate">{reservas.length}</h3>
                        </div>
                        <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg bg-white text-[#1E293B] border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                            <Building2 className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
                        </div>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200/60 text-[10px] text-slate-600 font-medium">
                        Todas as reservas
                    </div>
                </div>
            </div>

            {/* CONTROLS BAR (Mobile-First responsive flex) */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/60 space-y-3">
                {/* SUBTABS BAR: RESERVAS PRÓXIMAS (30d) vs HISTÓRICO vs TODAS */}
                <div className="flex items-center space-x-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/80 w-fit">
                    <button
                        type="button"
                        onClick={() => setStatusScopeFilter('proximas')}
                        className={`px-3.5 h-8 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 whitespace-nowrap ${
                            statusScopeFilter === 'proximas'
                                ? 'bg-white text-emerald-800 shadow-2xs border border-slate-200/80'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>🎯 Reservas Próximas ({proximasReservasCount})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setStatusScopeFilter('historico')}
                        className={`px-3.5 h-8 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                            statusScopeFilter === 'historico'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>📜 Histórico ({historicoReservasCount})</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setStatusScopeFilter('todas')}
                        className={`px-3.5 h-8 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                            statusScopeFilter === 'todas'
                                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <span>📁 Todas ({reservas.length})</span>
                    </button>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="relative flex-grow max-w-md">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input 
                            type="text" 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Buscar por hóspede, telefone ou vendedor..." 
                            className="w-full h-10 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-slate-800 transition-all font-medium placeholder:text-slate-400"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <div className="flex items-center space-x-2 bg-white px-3 h-10 rounded-lg border border-slate-200 hover:border-slate-300 transition-all shadow-2xs">
                            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            
                            <div className="relative inline-flex items-center">
                                <select 
                                    value={selectedMonthFilter}
                                    onChange={(e) => setSelectedMonthFilter(e.target.value)}
                                    className="appearance-none bg-transparent text-slate-800 text-xs font-semibold outline-none cursor-pointer pr-4"
                                >
                                    {MONTH_OPTIONS.map(m => (
                                        <option key={m} value={m}>{m}</option>
                                    ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 pointer-events-none" />
                            </div>

                            <span className="text-slate-200">|</span>

                            <div className="relative inline-flex items-center">
                                <select 
                                    value={selectedYearFilter}
                                    onChange={(e) => setSelectedYearFilter(e.target.value)}
                                    className="appearance-none bg-transparent text-slate-800 text-xs font-semibold outline-none cursor-pointer pr-4"
                                >
                                    {YEAR_OPTIONS.map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-0 pointer-events-none" />
                            </div>
                        </div>

                        <div className="hidden sm:flex bg-slate-100/70 p-0.5 rounded-lg border border-slate-200/80 items-center h-10">
                            <button 
                                onClick={() => setViewMode('tabela')}
                                className={`h-8 px-3 rounded-md text-xs flex items-center space-x-1.5 transition-all ${
                                    viewMode === 'tabela' ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
                                }`}
                            >
                                <Table className="w-3.5 h-3.5" />
                                <span>Tabela</span>
                            </button>
                            <button 
                                onClick={() => setViewMode('cards')}
                                className={`h-8 px-3 rounded-md text-xs flex items-center space-x-1.5 transition-all ${
                                    viewMode === 'cards' ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
                                }`}
                            >
                                <Grid className="w-3.5 h-3.5" />
                                <span>Cards</span>
                            </button>
                        </div>

                        <button 
                            onClick={() => {
                                setIsGroupedByMonth(!isGroupedByMonth);
                                triggerToast(`Agrupamento por mês ${!isGroupedByMonth ? 'ativado' : 'desativado'}`);
                            }} 
                            className={`h-10 px-3 rounded-lg flex items-center space-x-1.5 transition-all border min-h-[44px] ${
                                isGroupedByMonth ? 'bg-slate-100 border-slate-300 text-slate-900 font-bold shadow-2xs' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-medium shadow-2xs'
                            }`}
                        >
                            <Layers className="w-3.5 h-3.5 text-slate-500" />
                            <span className="hidden sm:inline">Agrupar por Mês</span>
                        </button>

                        <button 
                            onClick={() => setShowModal(true)} 
                            className="h-10 px-3.5 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg flex items-center space-x-1.5 font-medium transition-all shadow-2xs min-h-[44px]"
                        >
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                            <span className="text-xs">Nova Reserva</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* LIST OR GROUPED MONTHS */}
            {isGroupedByMonth ? (
                sortedGroupEntries.length === 0 ? (
                    <div className="bg-white p-8 rounded-xl border border-slate-200/60 text-center text-slate-500 text-xs font-medium">
                        Nenhuma reserva encontrada para o filtro selecionado ({selectedMonthFilter} / {selectedYearFilter}).
                    </div>
                ) : (
                    sortedGroupEntries.map(([monthGroup, resList]) => {
                        const monthTotal = resList.reduce((sum, item) => sum + item.totalAmount, 0);
                        const isCollapsed = collapsedMonths[monthGroup];

                        return (
                            <div key={monthGroup} className="space-y-2">
                                <div 
                                    onClick={() => toggleMonthCollapse(monthGroup)}
                                    className="flex items-center justify-between bg-slate-100/90 hover:bg-slate-200/70 text-slate-900 px-4 h-11 rounded-xl border border-slate-200/90 shadow-2xs cursor-pointer transition-all select-none group my-2"
                                >
                                    <div className="flex items-center space-x-2.5">
                                        <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 shadow-2xs flex items-center justify-center text-slate-700 group-hover:text-slate-900 transition-colors">
                                            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-800" />}
                                        </div>
                                        <Calendar className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                                        <h2 className="font-extrabold text-xs sm:text-sm text-slate-900 tracking-wide font-display">{monthGroup}</h2>
                                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200/80 text-slate-800 border border-slate-300/60 font-mono">
                                            {resList.length} {resList.length === 1 ? 'reserva' : 'reservas'}
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">Total Mês:</span>
                                        <span className="px-2.5 py-1 bg-[#F0FDF4] text-[#166534] border border-emerald-200/80 rounded-lg text-xs font-bold font-mono">
                                            R$ {monthTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
                                        </span>
                                    </div>
                                </div>

                                {!isCollapsed && (
                                    <>
                                        {/* DESKTOP TABLE VIEW */}
                                        <div className="hidden md:block bg-white rounded-xl border border-slate-200/60 overflow-hidden">
                                            <table className="w-full text-left border-collapse">
                                                <thead className="bg-slate-50/70 border-b border-slate-200/80 text-slate-500 text-[10px] font-bold uppercase tracking-wider h-10">
                                                    <tr>
                                                        <th className="px-4">Status</th>
                                                        <th className="px-4">Hóspede / WhatsApp</th>
                                                        <th className="px-4">Período</th>
                                                        <th className="px-4">Noites</th>
                                                        <th className="px-4">Valor Total (R$)</th>
                                                        <th className="px-4">Vendedor</th>
                                                        <th className="px-4 text-right">Ações</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                                                    {resList.map(r => (
                                                        <tr key={r.id} className="h-14 hover:bg-slate-50/60 transition-colors">
                                                            <td className="px-4">
                                                                <div className="flex items-center space-x-2">
                                                                    <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                                                        r.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                                                        r.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                                                        'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                                                    }`}>
                                                                        <span className={`w-1.5 h-1.5 rounded-full ${
                                                                            r.status === 'Quitado' ? 'bg-emerald-600' :
                                                                            r.status === 'Parcialmente Pago' ? 'bg-blue-600' : 'bg-amber-600'
                                                                        }`}></span>
                                                                        <span>{r.status}</span>
                                                                    </span>

                                                                    {r.isPast && (
                                                                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 border border-slate-200/80 rounded text-[10px] font-medium">Histórico</span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-4">
                                                                <span className="font-bold text-slate-900 block text-xs">{r.guestName}</span>
                                                                <span className="text-[11px] text-slate-500 font-mono font-medium">{r.guestPhone}</span>
                                                            </td>
                                                            <td className="px-4 text-slate-600 font-medium">
                                                                {r.checkInDate} ➔ {r.checkOutDate}
                                                            </td>
                                                            <td className="px-4">
                                                                <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-medium text-[11px]">{r.nightsCount} noites</span>
                                                            </td>
                                                            <td className="px-4">
                                                                <span className="font-bold text-slate-900 text-sm block">R$ {r.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                                <span className="text-[10px] text-slate-500 font-medium">Sinal: R$ {r.downPaymentAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                                                            </td>
                                                            <td className="px-4 text-slate-600 font-medium">{r.sellerName}</td>
                                                            <td className="px-4 text-right">
                                                                <div className="inline-flex items-center space-x-1.5">
                                                                    <button 
                                                                        onClick={() => sendContractPdfWhatsappMsgForReserva(r)} 
                                                                        className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center space-x-1 transition-all border border-slate-300"
                                                                        title="Enviar PDF do Contrato (Mensagem Separada 1)"
                                                                    >
                                                                        <span>📄 Contrato</span>
                                                                    </button>

                                                                    <button 
                                                                        onClick={() => sendBoasVindasPdfWhatsappMsgForReserva(r)} 
                                                                        className="h-8 px-2.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold inline-flex items-center space-x-1 transition-all border border-amber-300"
                                                                        title="Enviar PDF de Boas-Vindas (Programado 3 dias antes do check-in)"
                                                                    >
                                                                        <span>🌴 Boas-Vindas</span>
                                                                    </button>
                                                                    
                                                                    <button 
                                                                        onClick={() => handleOpenEditReservaModal(r)} 
                                                                        className="h-8 px-2.5 rounded-lg bg-transparent hover:bg-slate-100/80 text-slate-600 hover:text-slate-900 text-xs font-medium inline-flex items-center space-x-1 transition-all border border-slate-200/60"
                                                                    >
                                                                        <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                                                                        <span>Editar</span>
                                                                    </button>

                                                                    <button 
                                                                        onClick={() => { deleteReserva(r.id); triggerToast('Reserva removida'); }} 
                                                                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-all"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* MOBILE RESPONSIVE CARDS */}
                                        <div className="md:hidden space-y-3">
                                            {resList.map(r => (
                                                <div key={`mob-${r.id}`} className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-3 shadow-2xs">
                                                    <div className="flex justify-between items-start gap-2">
                                                        <div>
                                                            <h3 className="font-extrabold text-sm text-slate-900">{r.guestName}</h3>
                                                            <p className="text-xs text-slate-500 font-mono font-medium mt-0.5">{r.guestPhone}</p>
                                                        </div>
                                                        <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                                                            r.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                                            r.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                                            'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                                        }`}>
                                                            <span>{r.status}</span>
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 font-medium">
                                                        <span>{r.checkInDate} ➔ {r.checkOutDate}</span>
                                                        <span className="font-bold text-slate-900">{r.nightsCount} noites</span>
                                                    </div>

                                                    <div className="flex items-center justify-between pt-1">
                                                        <div>
                                                            <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Valor Total</span>
                                                            <p className="font-extrabold text-slate-900 text-base">R$ {r.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                                                        </div>

                                                        <div className="flex items-center space-x-1.5">
                                                            <button 
                                                                onClick={() => sendContractPdfWhatsappMsgForReserva(r)}
                                                                className="h-10 px-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg flex items-center space-x-1 transition-all shadow-2xs min-h-[44px]"
                                                                title="Enviar Contrato PDF"
                                                            >
                                                                <span>📄 Contrato</span>
                                                            </button>

                                                            <button 
                                                                onClick={() => sendBoasVindasPdfWhatsappMsgForReserva(r)}
                                                                className="h-10 px-2.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-lg flex items-center space-x-1 transition-all shadow-2xs min-h-[44px]"
                                                                title="Enviar Boas-Vindas PDF (3 dias pré-checkin)"
                                                            >
                                                                <span>🌴 Boas-Vindas</span>
                                                            </button>

                                                            <button 
                                                                onClick={() => handleOpenEditReservaModal(r)}
                                                                className="h-10 w-10 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-center min-h-[44px] min-w-[44px]"
                                                            >
                                                                <Edit3 className="w-4 h-4 text-slate-500" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })
                )
            ) : (
                <div className="space-y-3">
                    {filteredReservas.map(r => (
                        <div key={`flat-${r.id}`} className="bg-white p-4 rounded-xl border border-slate-200/80 space-y-3 shadow-2xs">
                            <div className="flex justify-between items-start gap-2">
                                <div>
                                    <h3 className="font-extrabold text-sm text-slate-900">{r.guestName}</h3>
                                    <p className="text-xs text-slate-500 font-mono font-medium mt-0.5">{r.guestPhone}</p>
                                </div>
                                <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${
                                    r.status === 'Quitado' ? 'bg-[#F0FDF4] text-[#166534] border-emerald-200/60' :
                                    r.status === 'Parcialmente Pago' ? 'bg-[#EFF6FF] text-[#1E40AF] border-blue-200/60' :
                                    'bg-[#FEFCE8] text-[#854D0E] border-amber-200/60'
                                }`}>
                                    <span>{r.status}</span>
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/60 font-medium">
                                <span>{r.checkInDate} ➔ {r.checkOutDate}</span>
                                <span className="font-bold text-slate-900">{r.nightsCount} noites</span>
                            </div>

                            <div className="flex items-center justify-between pt-1">
                                <div>
                                    <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">Valor Total</span>
                                    <p className="font-extrabold text-slate-900 text-base">R$ {r.totalAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                                </div>

                                <div className="flex items-center space-x-1.5">
                                    <button 
                                        onClick={() => sendContractPdfWhatsappMsgForReserva(r)}
                                        className="h-10 px-2.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg flex items-center space-x-1 transition-all shadow-2xs min-h-[44px]"
                                        title="Enviar Contrato PDF"
                                    >
                                        <span>📄 Contrato</span>
                                    </button>

                                    <button 
                                        onClick={() => sendBoasVindasPdfWhatsappMsgForReserva(r)}
                                        className="h-10 px-2.5 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-lg flex items-center space-x-1 transition-all shadow-2xs min-h-[44px]"
                                        title="Enviar Boas-Vindas PDF (3 dias pré-checkin)"
                                    >
                                        <span>🌴 Boas-Vindas</span>
                                    </button>

                                    <button 
                                        onClick={() => handleOpenEditReservaModal(r)}
                                        className="h-10 w-10 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center justify-center min-h-[44px] min-w-[44px]"
                                    >
                                        <Edit3 className="w-4 h-4 text-slate-500" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* MODAL CRIAR RESERVA */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/80 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <h3 className="text-base font-bold text-slate-900 tracking-tight">Nova Reserva</h3>
                            <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleCreateReserva} className="space-y-4 text-xs font-medium">
                            {isPast && (
                                <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-lg text-amber-900 text-xs font-medium flex items-start space-x-2.5 animate-in fade-in">
                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <strong className="font-bold">Reserva Retroativa:</strong>
                                        <p className="text-[11px] text-amber-800 mt-0.5">A data de Check-In selecionada é no passado.</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Nome do Hóspede *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={formGuestName} 
                                    onChange={e => setFormGuestName(e.target.value)} 
                                    placeholder="Nome completo do hóspede" 
                                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-medium text-xs" 
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">WhatsApp *</label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={formGuestPhone} 
                                        onChange={e => setFormGuestPhone(formatBrazilianPhone(e.target.value))} 
                                        maxLength={15}
                                        placeholder="(11) 98581-4130" 
                                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-mono text-xs" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Diária (R$)</label>
                                    <input type="number" value={formDailyRate} onChange={e => setFormDailyRate(Number(e.target.value))} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-semibold text-xs" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Check-In *</label>
                                    <input type="date" value={formCheckIn} onChange={e => setFormCheckIn(e.target.value)} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-medium text-xs" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Check-Out *</label>
                                    <input type="date" value={formCheckOut} onChange={e => setFormCheckOut(e.target.value)} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-medium text-xs" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Sinal (R$)</label>
                                    <input type="number" value={formDownPayment} onChange={e => setFormDownPayment(Number(e.target.value))} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-semibold text-xs" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Taxa Limpeza</label>
                                    <div className="w-full h-10 flex items-center bg-slate-50 text-slate-700 rounded-lg px-3 font-semibold border border-slate-200/60 text-xs">R$ 150,00</div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Quem fez a reserva *</label>
                                <select 
                                    value={formSellerName} 
                                    onChange={e => setFormSellerName(e.target.value)} 
                                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none font-semibold text-xs focus:border-slate-800"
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
                                <button type="button" onClick={() => setShowModal(false)} className="h-10 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium min-h-[44px]">Cancelar</button>
                                <button type="submit" className="h-10 px-4 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg font-medium min-h-[44px]">Confirmar Reserva</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL DE EDIÇÃO DE CLIENTE E RESERVA */}
            {editingReserva && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/80 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-lg bg-[#1E293B] text-white flex items-center justify-center">
                                    <Edit3 className="w-4 h-4 text-slate-200" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 tracking-tight leading-tight">Editar Hóspede & Reserva</h3>
                                    <p className="text-xs text-slate-500">Altere o nome, número do WhatsApp e dados financeiros</p>
                                </div>
                            </div>
                            <button onClick={() => setEditingReserva(null)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleSaveReservaEdit} className="space-y-3 text-xs font-medium">
                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Nome do Hóspede *</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={editGuestName} 
                                    onChange={e => setEditGuestName(e.target.value)} 
                                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-bold text-xs" 
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">WhatsApp do Hóspede *</label>
                                    <input 
                                        type="text" 
                                        required 
                                        value={editGuestPhone} 
                                        onChange={e => setEditGuestPhone(formatBrazilianPhone(e.target.value))} 
                                        maxLength={15}
                                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 font-mono font-bold outline-none focus:border-slate-800 transition-all text-xs" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Vendedor / Atendente</label>
                                    <input 
                                        type="text" 
                                        value={editSellerName} 
                                        onChange={e => setEditSellerName(e.target.value)} 
                                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-medium text-xs" 
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                                <div>
                                    <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Diária (R$):</label>
                                    <input 
                                        type="number" 
                                        value={editDailyRate} 
                                        onChange={e => setEditDailyRate(Number(e.target.value))} 
                                        className="w-full h-10 bg-white border border-slate-200 rounded-md px-2.5 text-slate-900 outline-none font-bold text-xs" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Sinal / Entrada (R$):</label>
                                    <input 
                                        type="number" 
                                        value={editDownPayment} 
                                        onChange={e => setEditDownPayment(Number(e.target.value))} 
                                        className="w-full h-10 bg-white border border-slate-200 rounded-md px-2.5 text-slate-900 outline-none font-bold text-xs" 
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
                                <button type="button" onClick={() => setEditingReserva(null)} className="h-10 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium min-h-[44px]">Cancelar</button>
                                <button type="submit" className="h-10 px-4 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg font-medium min-h-[44px]">Salvar Alterações</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* POP-UP INTERATIVO DE TESTE DO WHATSAPP */}
            {showWhatsappWebTestModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden space-y-0 max-h-[90vh] overflow-y-auto">
                        <div className="bg-[#075E54] text-white p-3 px-4 flex justify-between items-center">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                                    SP
                                </div>
                                <div>
                                    <h4 className="font-bold text-xs leading-tight">Solar das Palmeiras • {showWhatsappWebTestModal.guestName}</h4>
                                    <p className="text-[10px] text-emerald-200 font-mono font-semibold">{showWhatsappWebTestModal.phone} • Online</p>
                                </div>
                            </div>

                            <button onClick={() => setShowWhatsappWebTestModal(null)} className="text-white/80 hover:text-white p-2 min-h-[44px] min-w-[44px] flex items-center justify-center">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-4 bg-[#E5DDD5] min-h-[180px] flex flex-col justify-end space-y-2">
                            <div className="self-end bg-[#DCF8C6] text-slate-800 p-3 rounded-xl rounded-tr-none shadow-sm max-w-[420px] space-y-2 text-xs font-sans">
                                <p className="whitespace-pre-line leading-relaxed font-normal">
                                    {showWhatsappWebTestModal.text}
                                </p>

                                {showWhatsappWebTestModal.pdfUrl && (
                                    <div className="bg-white/95 p-2.5 rounded-lg border border-emerald-200/80 flex items-center space-x-2.5 my-1">
                                        <div className="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                                            📄 PDF
                                        </div>
                                        <div className="overflow-hidden flex-1">
                                            <span className="font-extrabold text-[11px] text-slate-900 truncate block">
                                                {showWhatsappWebTestModal.pdfName || 'Documento_Anexo.pdf'}
                                            </span>
                                            <span className="text-[10px] text-slate-500 font-medium block">
                                                Documento PDF em Anexo
                                            </span>
                                        </div>
                                        <a 
                                            href={showWhatsappWebTestModal.pdfUrl} 
                                            target="_blank" 
                                            rel="noreferrer"
                                            className="px-2 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[10px] font-bold shrink-0 shadow-2xs"
                                        >
                                            Abrir PDF
                                        </a>
                                    </div>
                                )}

                                <div className="text-right text-[10px] text-slate-500 font-semibold flex items-center justify-end space-x-1">
                                    <span>10:52 AM</span>
                                    <span className="text-blue-500 font-bold">✓✓</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 bg-white border-t border-slate-100 space-y-3">
                            <div className="text-xs text-slate-500 text-center font-medium">
                                Enviando mensagem para o número: <strong className="text-emerald-700 font-mono font-bold">{showWhatsappWebTestModal.phone}</strong>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <button 
                                    onClick={() => handleShareNativePdf(showWhatsappWebTestModal)}
                                    className="h-10 bg-[#165B4C] hover:bg-[#0D4337] text-white rounded-lg text-xs font-bold flex items-center justify-center space-x-2 transition-all min-h-[44px]"
                                >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Anexar PDF & Enviar WhatsApp</span>
                                </button>

                                <button 
                                    onClick={() => {
                                        triggerToast(`Simulação enviada com sucesso para ${showWhatsappWebTestModal.guestName}!`);
                                        setShowWhatsappWebTestModal(null);
                                    }}
                                    className="h-10 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-all min-h-[44px]"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Simular Disparo Local</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReservasPage;
