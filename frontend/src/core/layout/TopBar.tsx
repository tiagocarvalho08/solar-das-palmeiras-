import React, { useState, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu as MenuIcon, Search, User, LogOut, ShieldCheck } from 'lucide-react';
import { Menu, Transition } from '@headlessui/react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { NotificationPopover } from '../../modules/notifications/ui/NotificationPopover';
import { useAuth } from '../../modules/auth/context/AuthContext';
import { Modal, Button } from '../../core/ui';
import { MfaSetupModal } from '../../modules/auth/ui/MfaSetupModal';
import clsx from 'clsx';
import { permissionsApi } from '../../modules/permissions/api/permissionsApi';

interface TopBarProps {
    onMenuClick: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onMenuClick }) => {
    const { t } = useTranslation(['common']);
    const { settings } = useTheme();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
     const [searchTerm, setSearchTerm] = useState('');
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
    const [hasSearchPermission, setHasSearchPermission] = useState(false);

    const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchTerm.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchTerm)}`);
        }
    };

    React.useEffect(() => {
        if (user?.mfaPendingSetup) {
            setIsMfaModalOpen(true);
        }
    }, [user]);

    React.useEffect(() => {
        const checkSearchPermission = async () => {
            if (!user) return;
            try {
                const perms = await permissionsApi.getUserPermissions('current');
                const hasPerm = perms.some((p: any) => p.permission?.name === 'search_view');
                setHasSearchPermission(hasPerm);
            } catch (err) {
                console.error('Error fetching user permissions for search:', err);
                setHasSearchPermission(false);
            }
        };
        checkSearchPermission();
    }, [user]);

    const handleLogout = () => {
        logout();
        navigate('/login');
        setIsLogoutModalOpen(false);
    };

    return (
        <header className="h-16 border-b border-gray-200 flex items-center justify-between px-4 sticky top-0 z-30" style={{ backgroundColor: 'var(--topbar-color)' }}>
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600"
                >
                    <MenuIcon size={20} />
                </button>
                <div className="flex items-center gap-2">
                    {settings.logoUrl ? (
                        <img src={settings.logoUrl} alt="Logo" className="h-6 w-auto" />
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

            {hasSearchPermission && (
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
            )}

            <div className="flex items-center gap-2">
                <NotificationPopover />
                <div className="h-8 w-px bg-gray-200 mx-2 hidden sm:block"></div>

                <Menu as="div" className="relative">
                    <Menu.Button className="flex items-center gap-2 p-1 hover:bg-gray-100 rounded-lg transition-colors">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600">
                            <User size={18} />
                        </div>
                        <div className="text-left hidden md:block">
                            <p className="text-sm font-medium text-gray-700">{user?.fullName || user?.username || 'Usuário'}</p>
                            <p className="text-xs text-gray-500">Logado</p>
                        </div>
                    </Menu.Button>
                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-100"
                        enterFrom="transform opacity-0 scale-95"
                        enterTo="transform opacity-100 scale-100"
                        leave="transition ease-in duration-75"
                        leaveFrom="transform opacity-100 scale-100"
                        leaveTo="transform opacity-0 scale-95"
                    >
                        <Menu.Items className="absolute right-0 mt-2 w-56 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                            <div className="px-1 py-1 ">
                                <Menu.Item>
                                    {({ active }) => (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                console.log('Opening MFA Modal');
                                                setIsMfaModalOpen(true);
                                            }}
                                            className={clsx(
                                                active ? 'bg-primary-50 text-primary-900' : 'text-gray-900',
                                                'group flex w-full items-center rounded-md px-2 py-2 text-sm'
                                            )}
                                        >
                                            <ShieldCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                                            Configurar MFA
                                        </button>
                                    )}
                                </Menu.Item>
                                <Menu.Item>
                                    {({ active }) => (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                console.log('Opening Logout Modal');
                                                setIsLogoutModalOpen(true);
                                            }}
                                            className={clsx(
                                                active ? 'bg-red-50 text-red-900' : 'text-gray-900',
                                                'group flex w-full items-center rounded-md px-2 py-2 text-sm'
                                            )}
                                        >
                                            <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                                            Sair
                                        </button>
                                    )}
                                </Menu.Item>
                            </div>
                        </Menu.Items>
                    </Transition>
                </Menu>
            </div>

            <Modal
                title={t('logoutConfirmTitle', 'Confirmar Saída')}
                isOpen={isLogoutModalOpen}
                onClose={() => setIsLogoutModalOpen(false)}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setIsLogoutModalOpen(false)}>
                            {t('cancel', 'Cancelar')}
                        </Button>
                        <Button variant="danger" onClick={handleLogout}>
                            {t('logout', 'Sair')}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p>{t('logoutConfirmMessage', 'Deseja realmente sair do sistema?')}</p>
                </div>
            </Modal>

            <MfaSetupModal
                isOpen={isMfaModalOpen}
                onClose={() => setIsMfaModalOpen(false)}
                enforced={user?.mfaEnforced}
            />
        </header>
    );
};
