import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, User } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';
import { NotificationPopover } from '../../modules/notifications/ui/NotificationPopover';
import { useAuth } from '../../modules/auth/context/AuthContext';

interface TopBarProps {
    onMenuClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick }) => {
    const { settings } = useTheme();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');

    const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchTerm.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
        }
    };

    return (
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sticky top-0 z-10">
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
                >
                    <Menu size={20} />
                </button>
                <div className="flex items-center gap-2">
                    {settings.logoUrl ? (
                        <img src={settings.logoUrl} alt="Logo" className="h-8 w-auto" />
                    ) : (
                        <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold"
                            style={{ backgroundColor: settings.primaryColor }}
                        >
                            {settings.title.charAt(0)}
                        </div>
                    )}
                    <span className="font-semibold text-gray-800 text-lg hidden sm:block">{settings.title}</span>
                </div>
            </div>

            <div className={`flex-1 max-w-xl mx-4 transition-all duration-300 ${settings.logoUrl ? 'hidden md:block' : 'hidden sm:block'}`}>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleSearch}
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                </div>
            </div>

            <div className="flex items-center gap-2">
                <NotificationPopover />
                <div className="h-8 w-px bg-gray-200 mx-2 hidden sm:block"></div>
                <button
                    onClick={() => {
                        if (window.confirm('Deseja realmente sair?')) {
                            logout();
                            navigate('/login');
                        }
                    }}
                    className="flex items-center gap-2 p-1 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600">
                        <User size={18} />
                    </div>
                    <div className="text-left hidden md:block">
                        <p className="text-sm font-medium text-gray-700">{user?.fullName || user?.username || 'Usuário'}</p>
                        <p className="text-xs text-gray-500">Logado</p>
                    </div>
                </button>
            </div>
        </header>
    );
};
