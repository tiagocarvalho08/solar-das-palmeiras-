import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, Rocket, Zap, Menu } from 'lucide-react';
import { useAuth } from '../../auth/context/AuthContext';

export const SalesPilotLayout: React.FC = () => {
    const { user } = useAuth();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

    return (
        <div className="flex h-screen bg-[#F8FAFC] text-[#0F172A] font-sans overflow-hidden">
            {/* Sidebar - Oculta no mobile por padrão, visível no desktop */}
            <aside className={`
                fixed inset-y-0 left-0 z-50 w-72 bg-[#0F172A] transform transition-transform duration-300 ease-in-out border-r border-white/5 flex flex-col shrink-0
                lg:relative lg:translate-x-0
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                {/* Logo / Brand */}
                <div className="p-8 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                        <Zap className="text-white fill-current" size={24} />
                    </div>
                    <span className="text-xl font-black tracking-tighter text-white">SalesPilot</span>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-2">
                    <NavItem to="/admin/salespilot" icon={<LayoutDashboard size={20} />} label="Dashboard Copilot" end />
                    <NavItem to="/admin/salespilot/leads" icon={<Users size={20} />} label="Gestão de Leads" />
                    <NavItem to="/admin/salespilot/campaigns" icon={<Rocket size={20} />} label="Campanhas IA" />
                    <NavItem to="/admin/salespilot/settings" icon={<Menu size={20} />} label="Configurações" />
                </nav>

                {/* Perfil do Vendedor */}
                <div className="p-6 border-t border-white/5 bg-[#0F172A]">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-blue-500/30">
                            {user?.name?.substring(0, 1) || 'U'}
                        </div>
                        <div className="flex-1">
                            <span className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-1 block">Salesperson</span>
                            <p className="text-sm font-black truncate text-white">{user?.name || 'Vendedor'}</p>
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
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-[#0F172A]/95 backdrop-blur-xl p-2 rounded-[1.5rem] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 max-w-[90vw]">
                    <DockItem to="/admin/salespilot" label="DASHBOARD" />
                    <DockItem to="/admin/salespilot/leads" label="LEAD 360º" />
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
            flex items-center gap-4 px-5 py-3.5 rounded-2xl transition-all duration-300 group
            ${isActive 
                ? 'bg-blue-600 text-white font-black shadow-[0_0_25px_rgba(37,99,235,0.6)] scale-[1.02]' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'}
        `}
    >
        <span className={`transition-colors duration-300 ${label.includes('Dashboard') ? 'group-[.active]:text-white' : ''}`}>
            {icon}
        </span>
        <span className="text-sm tracking-tight font-black">{label}</span>
    </NavLink>
);

const DockItem = ({ to, label }: { to: string, label: string }) => (
    <NavLink
        to={to}
        className={({ isActive }) => `
            px-5 py-2.5 rounded-xl text-[10px] font-black tracking-widest transition-all duration-300
            ${isActive 
                ? 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.3)] scale-105' 
                : 'text-white/70 hover:text-white'}
        `}
    >
        {label}
    </NavLink>
);
