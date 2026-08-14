import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, Rocket, Settings, Zap, Menu, Sparkles } from 'lucide-react';
import { useAuth } from '../../auth/context/AuthContext';
import './styles/SalesPilotLayout.css';

import { SalesPilotChat } from './SalesPilotChat';

export const SalesPilotLayout: React.FC = () => {
    const { user } = useAuth();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
    const [isAiChatOpen, setIsAiChatOpen] = React.useState(false);

    return (
        <div id="salespilot-layout-root" className="flex h-screen overflow-hidden">
            {/* Chat IA Lateral */}
            <SalesPilotChat isOpen={isAiChatOpen} onClose={() => setIsAiChatOpen(false)} />

            {/* Sidebar - Oculta no mobile por padrão, visível no desktop */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-72 transform transition-transform duration-300 ease-in-out flex flex-col shrink-0
                lg:relative lg:translate-x-0
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                {/* Logo / Brand */}
                <div className="p-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                        <Zap className="text-white fill-current" size={24} />
                    </div>
                    <span className="text-xl logo-text">SalesPilot</span>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-3">
                    <NavItem to="/admin/salespilot" icon={<LayoutDashboard size={20} />} label="Dashboard Copilot" end />
                    <NavItem to="/admin/salespilot/leads" icon={<Users size={20} />} label="Gestão de Leads" />
                    <NavItem to="/admin/salespilot/campaigns" icon={<Rocket size={20} />} label="Campanhas IA" />
                    <NavItem to="/admin/salespilot/settings" icon={<Settings size={20} />} label="Configurações" />
                </nav>

                {/* Perfil do Vendedor */}
                <div className="p-6 border-t border-white/5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-blue-500/30">
                            {user?.name?.substring(0, 1) || 'U'}
                        </div>
                        <div className="flex-1">
                            <span className="text-[10px] profile-role uppercase mb-1 block">Salesperson</span>
                            <p className="text-sm profile-name truncate">{user?.name || 'Vendedor'}</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Overlay para fechar menu mobile */}
            {isMobileMenuOpen && (
                <div 
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-w-0 relative h-full overflow-y-auto">
                {/* Header Mobile - Visível apenas em telas pequenas */}
                <div className="lg:hidden p-4 bg-white border-b flex justify-between items-center sticky top-0 z-30">
                    <div className="flex items-center gap-2">
                        <Zap className="text-blue-600" size={20} />
                        <span className="font-black tracking-tighter">SalesPilot</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 text-gray-500">
                        <Menu size={24} />
                    </button>
                </div>

                <div className="p-4 lg:p-12 pb-32">
                    <Outlet />
                </div>

                {/* Dock Flutuante Inferior */}
                <div className="dock-container fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1 p-2 rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 max-w-[90vw]">
                    <DockItem to="/admin/salespilot" label="DASHBOARD" />
                    <DockItem to="/admin/salespilot/leads" label="LEAD 360º" />
                    
                    {/* Botão Especial IA - Floating Glow Effect */}
                    <button 
                        onClick={() => setIsAiChatOpen(true)}
                        className="relative group flex items-center gap-3 px-8 py-3 rounded-2xl text-[10px] font-black tracking-widest bg-gradient-to-r from-blue-600 to-indigo-600 text-white transition-all shadow-[0_10px_30px_rgba(59,130,246,0.5)] hover:scale-105 active:scale-95 mx-2 overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:animate-shimmer" />
                        <Sparkles size={16} className="animate-pulse text-blue-200" />
                        <span className="relative z-10">FALAR COM IA</span>
                    </button>

                    <DockItem to="/admin/salespilot/campaigns" label="EDITOR RÉGUA" />
                </div>
            </main>
        </div>
    );
};

const NavItem = ({ to, icon, label, end = false }: { to: string, icon: React.ReactNode, label: string, end?: boolean }) => (
    <NavLink
        to={to}
        end={end}
        className={({ isActive }) => `
            nav-item flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group
            ${isActive ? 'active' : ''}
        `}
    >
        <span className="shrink-0 transition-colors duration-300">
            {icon}
        </span>
        <span className="text-sm tracking-tight">{label}</span>
    </NavLink>
);

const DockItem = ({ to, label }: { to: string, label: string }) => (
    <NavLink
        to={to}
        className={({ isActive }) => `
            dock-item px-5 py-2.5 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300
            ${isActive ? 'active' : ''}
        `}
    >
        {label}
    </NavLink>
);

