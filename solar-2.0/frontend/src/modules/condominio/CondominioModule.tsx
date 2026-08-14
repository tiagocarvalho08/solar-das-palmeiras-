import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Bookmark, Calendar, DollarSign, Home, Plus, X, ChevronDown, CheckCircle2, MessageCircle, FileText, AlertTriangle, Building2, Smartphone } from 'lucide-react';

import { CondominioProvider, useCondominio } from './context/CondominioContext';
import ReservasPage from './pages/ReservasPage';
import AgendaPage from './pages/AgendaPage';
import FinanceiroPage from './pages/FinanceiroPage';
import RegrasCasasPage from './pages/RegrasCasasPage';

const formatBrazilianPhone = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 11);
    if (!digits) return '';
    if (digits.length <= 2) return `(${digits}`;
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

const CondominioLayoutContent: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { addReserva } = useCondominio();

    const [showGlobalModal, setShowGlobalModal] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    // PWA Install Prompt State
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [showInstallBanner, setShowInstallBanner] = useState<boolean>(true);

    useEffect(() => {
        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setShowInstallBanner(true);
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    const handleInstallPwa = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                triggerToast('Aplicativo instalado no celular com sucesso!');
            }
            setDeferredPrompt(null);
            setShowInstallBanner(false);
        } else {
            alert('Para instalar este app no seu celular:\n\n• No iPhone (Safari): Toque em "Compartilhar" ➔ "Adicionar à Tela de Início".\n• No Android (Chrome): Toque no menu (3 pontinhos) ➔ "Instalar Aplicativo".');
            triggerToast('Instruções de instalação enviadas!');
        }
    };

    // Instant WhatsApp Modal State after creation
    const [createdReservaWhatsappModal, setCreatedReservaWhatsappModal] = useState<{
        guestName: string;
        guestPhone: string;
        checkInDate: string;
        checkOutDate: string;
    } | null>(null);

    // Editable WhatsApp Message State
    const [editableWhatsappText, setEditableWhatsappText] = useState<string>('');
    const [includeContractPdf, setIncludeContractPdf] = useState<boolean>(true);

    // Global Modal Form States
    const [formGuestName, setFormGuestName] = useState('');
    const [formGuestPhone, setFormGuestPhone] = useState('');
    const [formCheckIn, setFormCheckIn] = useState('2026-08-15');
    const [formCheckOut, setFormCheckOut] = useState('2026-08-18');
    const [formDailyRate, setFormDailyRate] = useState(480);
    const [formDownPayment, setFormDownPayment] = useState(650);
    const [formSellerName, setFormSellerName] = useState('Tiago C.');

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

    const getActiveTab = () => {
        if (location.pathname.includes('/agenda')) return 'agenda';
        if (location.pathname.includes('/financeiro')) return 'financeiro';
        if (location.pathname.includes('/regras')) return 'regras';
        return 'reservas';
    };

    const activeTab = getActiveTab();

    const buildDefaultWhatsappText = (hospede: string, checkIn: string, checkOut: string, includeContract: boolean) => {
        let msg = `Olá ${hospede}! Confirmação da sua estadia no Solar das Palmeiras (${checkIn} a ${checkOut}).\n\nRede Wi-Fi: Solar das Palmeiras\nSenha: SolarPalmeiras2026\nCheck-in: 14:00 | Check-out: 12:00\nRegras da Casa: Proibido som alto após as 22h.`;
        if (includeContract) {
            msg += `\n\n📄 Contrato de Locação: https://solardaspalmeiras.com.br/contratos/Modelo_Contrato_Solar_das_Palmeiras.pdf`;
        }
        return msg;
    };

    const handleCreateGlobalReserva = async (e: React.FormEvent) => {
        e.preventDefault();

        const dInFormatted = formCheckIn.split('-').reverse().join('/');
        const dOutFormatted = formCheckOut.split('-').reverse().join('/');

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

            setShowGlobalModal(false);

            const initialText = buildDefaultWhatsappText(formGuestName, dInFormatted, dOutFormatted, true);
            setEditableWhatsappText(initialText);
            setIncludeContractPdf(true);

            setCreatedReservaWhatsappModal({
                guestName: formGuestName,
                guestPhone: formGuestPhone,
                checkInDate: dInFormatted,
                checkOutDate: dOutFormatted
            });

            triggerToast(isPast ? 'Reserva retroativa cadastrada no histórico!' : 'Nova reserva cadastrada com sucesso!');
        } catch (err: any) {
            triggerToast('⚠️ Operação cancelada: Data já reservada!');
        }
    };

    const toggleContractPdfInMessage = (include: boolean) => {
        setIncludeContractPdf(include);
        if (!createdReservaWhatsappModal) return;
        const updatedMsg = buildDefaultWhatsappText(
            createdReservaWhatsappModal.guestName,
            createdReservaWhatsappModal.checkInDate,
            createdReservaWhatsappModal.checkOutDate,
            include
        );
        setEditableWhatsappText(updatedMsg);
    };

    const dispatchWhatsappWeb = (phone: string, text: string) => {
        alert(`[Disparo de Mensagem Personalizada do WhatsApp]\n\nPara: ${phone}\n\nMensagem:\n${text}`);
        triggerToast(`Mensagem enviada com sucesso!`);
        setCreatedReservaWhatsappModal(null);
    };

    return (
        <div className="min-h-screen bg-white font-sans text-slate-900 antialiased selection:bg-slate-900 selection:text-white flex flex-col md:flex-row">
            {toastMessage && (
                <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 bg-[#1E293B] text-white px-4 py-3 rounded-xl shadow-lg flex items-center space-x-2.5 text-xs font-medium border border-slate-800 animate-in fade-in">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>{toastMessage}</span>
                </div>
            )}

            {/* MINIMALIST SOBER PWA INSTALL BANNER */}
            {showInstallBanner && (
                <div className="bg-[#1E293B] text-slate-200 px-4 py-2 flex items-center justify-between text-xs border-b border-slate-800 md:hidden z-50 sticky top-0">
                    <div className="flex items-center space-x-2">
                        <Smartphone className="w-3.5 h-3.5 text-slate-300" />
                        <span className="font-medium text-[11px]">Instalar App Solar Palmeiras</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button 
                            onClick={handleInstallPwa}
                            className="h-7 px-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded text-[11px] border border-white/20 transition-all"
                        >
                            Instalar
                        </button>
                        <button onClick={() => setShowInstallBanner(false)} className="p-1 text-slate-400 hover:text-white">
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>
            )}

            {/* MOBILE TOP HEADER BAR */}
            <header className="md:hidden bg-white border-b border-slate-200/80 px-4 h-14 flex items-center justify-between sticky top-0 z-30 shadow-2xs">
                <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-md bg-[#1E293B] text-white font-bold text-xs flex items-center justify-center">
                        <Building2 className="w-3.5 h-3.5 text-slate-200" />
                    </div>
                    <span className="font-extrabold text-xs text-slate-900 tracking-tight">Solar Palmeiras</span>
                </div>

                <div className="flex items-center space-x-2">
                    <div className="relative flex items-center">
                        <select className="appearance-none h-8 bg-slate-50 border border-slate-200 text-slate-800 rounded-md pl-2 pr-6 text-[11px] font-semibold outline-none cursor-pointer">
                            <option value="Tiago">Tiago C.</option>
                            <option value="Ana">Ana S.</option>
                        </select>
                        <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 pointer-events-none" />
                    </div>

                    <button 
                        onClick={() => setShowGlobalModal(true)} 
                        className="h-8 px-2.5 bg-[#1E293B] hover:bg-slate-900 text-white rounded-md text-xs font-medium flex items-center space-x-1 transition-all"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Nova</span>
                    </button>
                </div>
            </header>

            {/* DESKTOP SIDEBAR */}
            <aside className="hidden md:flex w-64 bg-white border-r border-slate-200/60 flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
                <div className="p-5 space-y-6">
                    <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-lg bg-[#1E293B] text-white font-bold text-xs flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-slate-200" />
                        </div>
                        <div>
                            <h1 className="font-extrabold text-sm text-slate-900 leading-none tracking-tight">Solar das Palmeiras</h1>
                            <p className="text-[10px] text-slate-500 font-medium tracking-wider uppercase mt-1">Gestão de Reservas</p>
                        </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-slate-200/60 space-y-1">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Vendedor Ativo</label>
                        <div className="relative flex items-center">
                            <select className="appearance-none w-full h-8 bg-white border border-slate-200/80 text-slate-800 rounded-md pl-2.5 pr-7 text-xs font-medium outline-none hover:border-slate-300 cursor-pointer focus:border-slate-800 transition-all leading-none">
                                <option value="Tiago Carvalho">Tiago Carvalho</option>
                                <option value="Ana Silva">Ana Silva</option>
                                <option value="Carlos Souza">Carlos Souza</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 pointer-events-none" />
                        </div>
                    </div>

                    <nav className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">Navegação Principal</p>
                        
                        <button 
                            onClick={() => navigate('/condominio/reservas')} 
                            className={`w-full h-9 px-3 rounded-lg text-xs font-medium flex items-center space-x-3 transition-all ${
                                activeTab === 'reservas' 
                                    ? 'bg-slate-100 text-slate-900 border-l-2 border-[#1E293B] font-bold' 
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <Bookmark className={`w-4 h-4 ${activeTab === 'reservas' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                            <span>Reservas</span>
                        </button>

                        <button 
                            onClick={() => navigate('/condominio/agenda')} 
                            className={`w-full h-9 px-3 rounded-lg text-xs font-medium flex items-center space-x-3 transition-all ${
                                activeTab === 'agenda' 
                                    ? 'bg-slate-100 text-slate-900 border-l-2 border-[#1E293B] font-bold' 
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <Calendar className={`w-4 h-4 ${activeTab === 'agenda' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                            <span>Agenda & Ocupação</span>
                        </button>

                        <button 
                            onClick={() => navigate('/condominio/financeiro')} 
                            className={`w-full h-9 px-3 rounded-lg text-xs font-medium flex items-center space-x-3 transition-all ${
                                activeTab === 'financeiro' 
                                    ? 'bg-slate-100 text-slate-900 border-l-2 border-[#1E293B] font-bold' 
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <DollarSign className={`w-4 h-4 ${activeTab === 'financeiro' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                            <span>DRE Financeiro</span>
                        </button>

                        <button 
                            onClick={() => navigate('/condominio/regras')} 
                            className={`w-full h-9 px-3 rounded-lg text-xs font-medium flex items-center space-x-3 transition-all ${
                                activeTab === 'regras' 
                                    ? 'bg-slate-100 text-slate-900 border-l-2 border-[#1E293B] font-bold' 
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <Home className={`w-4 h-4 ${activeTab === 'regras' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                            <span>Regras & Casas</span>
                        </button>
                    </nav>
                </div>

                <div className="p-5 border-t border-slate-100">
                    <button 
                        onClick={() => setShowGlobalModal(true)} 
                        className="w-full h-9 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg text-xs font-medium flex items-center justify-center space-x-2 transition-all shadow-2xs"
                    >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Nova Reserva</span>
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT AREA */}
            <main className="flex-grow p-4 md:p-8 bg-white overflow-y-auto max-w-full pb-20 md:pb-8 space-y-6">
                <Routes>
                    <Route path="/" element={<Navigate to="reservas" replace />} />
                    <Route path="reservas" element={<ReservasPage />} />
                    <Route path="agenda" element={<AgendaPage />} />
                    <Route path="financeiro" element={<FinanceiroPage />} />
                    <Route path="regras" element={<RegrasCasasPage />} />
                    <Route path="*" element={<Navigate to="reservas" replace />} />
                </Routes>
            </main>

            {/* MOBILE BOTTOM NAVIGATION BAR */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200/80 h-16 flex items-center justify-around shadow-lg px-2">
                <button 
                    onClick={() => navigate('/condominio/reservas')}
                    className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'reservas' ? 'text-[#1E293B] font-bold' : 'text-slate-400 hover:text-slate-700'
                    }`}
                >
                    <Bookmark className={`w-5 h-5 ${activeTab === 'reservas' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                    <span className="text-[10px] mt-0.5 font-medium">Reservas</span>
                </button>

                <button 
                    onClick={() => navigate('/condominio/agenda')}
                    className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'agenda' ? 'text-[#1E293B] font-bold' : 'text-slate-400 hover:text-slate-700'
                    }`}
                >
                    <Calendar className={`w-5 h-5 ${activeTab === 'agenda' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                    <span className="text-[10px] mt-0.5 font-medium">Agenda</span>
                </button>

                <button 
                    onClick={() => navigate('/condominio/financeiro')}
                    className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'financeiro' ? 'text-[#1E293B] font-bold' : 'text-slate-400 hover:text-slate-700'
                    }`}
                >
                    <DollarSign className={`w-5 h-5 ${activeTab === 'financeiro' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                    <span className="text-[10px] mt-0.5 font-medium">Financeiro</span>
                </button>

                <button 
                    onClick={() => navigate('/condominio/regras')}
                    className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center px-3 py-1 rounded-lg transition-all ${
                        activeTab === 'regras' ? 'text-[#1E293B] font-bold' : 'text-slate-400 hover:text-slate-700'
                    }`}
                >
                    <Home className={`w-5 h-5 ${activeTab === 'regras' ? 'text-[#1E293B]' : 'text-slate-400'}`} />
                    <span className="text-[10px] mt-0.5 font-medium">Regras</span>
                </button>
            </nav>

            {/* MINIMALIST MODAL */}
            {showGlobalModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/80 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <h3 className="text-base font-bold text-slate-900 tracking-tight">Nova Reserva</h3>
                            <button onClick={() => setShowGlobalModal(false)} className="text-slate-400 hover:text-slate-600 p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"><X className="w-5 h-5" /></button>
                        </div>

                        <form onSubmit={handleCreateGlobalReserva} className="space-y-4 text-xs font-medium">
                            {isPast && (
                                <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-lg text-amber-900 text-xs font-medium flex items-start space-x-2.5 animate-in fade-in">
                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <strong className="font-bold">Reserva Retroativa:</strong>
                                        <p className="text-[11px] text-amber-800 mt-0.5">
                                            A data de Check-In selecionada é anterior a hoje. Ela será registrada no histórico de lançamentos do mês correspondente.
                                        </p>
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
                                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-medium text-xs" 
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
                                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-mono text-xs" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Valor Diária (R$)</label>
                                    <input type="number" value={formDailyRate} onChange={e => setFormDailyRate(Number(e.target.value))} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-semibold text-xs" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Check-In *</label>
                                    <input type="date" value={formCheckIn} onChange={e => setFormCheckIn(e.target.value)} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all cursor-pointer font-medium text-xs" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Check-Out *</label>
                                    <input type="date" value={formCheckOut} onChange={e => setFormCheckOut(e.target.value)} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all cursor-pointer font-medium text-xs" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Sinal / Entrada (R$)</label>
                                    <input type="number" value={formDownPayment} onChange={e => setFormDownPayment(Number(e.target.value))} className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-semibold text-xs" />
                                </div>
                                <div>
                                    <label className="block text-slate-600 mb-1 font-semibold">Taxa de Limpeza</label>
                                    <div className="w-full h-10 flex items-center bg-slate-50 text-slate-700 rounded-lg px-3 font-semibold border border-slate-200/60 text-xs">R$ 150,00</div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-slate-600 mb-1 font-semibold">Quem fez a reserva *</label>
                                <select 
                                    value={formSellerName} 
                                    onChange={e => setFormSellerName(e.target.value)} 
                                    className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-slate-900 outline-none focus:border-slate-800 transition-all font-semibold text-xs"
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
                                <button type="button" onClick={() => setShowGlobalModal(false)} className="h-10 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 font-medium min-h-[44px]">Cancelar</button>
                                <button type="submit" className="h-10 px-4 bg-[#1E293B] hover:bg-slate-900 text-white rounded-lg font-medium min-h-[44px]">Confirmar Reserva</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* INSTANT EDITABLE WHATSAPP MODAL */}
            {createdReservaWhatsappModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200/80 space-y-4">
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200/60 shrink-0">
                                <CheckCircle2 className="w-4.5 h-4.5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 tracking-tight leading-tight">Reserva Confirmada com Sucesso!</h3>
                                <p className="text-xs text-slate-500">
                                    Reserva de <strong className="text-slate-900">{createdReservaWhatsappModal.guestName}</strong> ({createdReservaWhatsappModal.checkInDate} a {createdReservaWhatsappModal.checkOutDate}).
                                </p>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex justify-between items-center">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Mensagem Personalizada do WhatsApp:
                                </label>

                                <button 
                                    type="button" 
                                    onClick={() => toggleContractPdfInMessage(!includeContractPdf)}
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center space-x-1 border transition-all ${
                                        includeContractPdf 
                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                                            : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    <FileText className="w-3 h-3" />
                                    <span>{includeContractPdf ? '✓ Contrato PDF' : '+ Contrato PDF'}</span>
                                </button>
                            </div>

                            <textarea 
                                value={editableWhatsappText}
                                onChange={(e) => setEditableWhatsappText(e.target.value)}
                                rows={5}
                                className="w-full p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 font-mono outline-none focus:border-slate-800 transition-all leading-relaxed resize-none"
                                placeholder="Edite a mensagem completa antes de enviar..."
                            />
                        </div>

                        <div className="space-y-2 pt-1">
                            <button 
                                onClick={() => dispatchWhatsappWeb(createdReservaWhatsappModal.guestPhone, editableWhatsappText)} 
                                className="w-full h-10 bg-[#165B4C] hover:bg-[#0D4337] text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-2 transition-all min-h-[44px]"
                            >
                                <MessageCircle className="w-4 h-4" />
                                <span>Enviar Mensagem no WhatsApp</span>
                            </button>

                            <button 
                                onClick={() => setCreatedReservaWhatsappModal(null)} 
                                className="w-full h-8 text-slate-500 hover:text-slate-900 text-xs font-medium min-h-[44px]"
                            >
                                Concluir sem Enviar Agora
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export const CondominioModule: React.FC = () => {
    return (
        <CondominioProvider>
            <CondominioLayoutContent />
        </CondominioProvider>
    );
};

export default CondominioModule;
