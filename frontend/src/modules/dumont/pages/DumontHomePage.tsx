import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Select, Card } from '../../../core/ui';
import { Building2, Coins, Receipt, BotMessageSquare } from 'lucide-react';
import { DumontAccountService } from '../services/DumontAccountService';
import { DumontStatementService } from '../services/DumontStatementService';
import type { DumontAccount } from '../types';

const DumontHomePage: React.FC = () => {
    const { t } = useTranslation('dumont');
    const navigate = useNavigate();

    const [accounts, setAccounts] = useState<DumontAccount[]>([]);
    const [activeAccountId, setActiveAccountId] = useState<string>('');
    const [totalCredits, setTotalCredits] = useState<number>(0);

    useEffect(() => {
        loadAccounts();
    }, []);

    useEffect(() => {
        if (activeAccountId) {
            loadCredits(activeAccountId);
            localStorage.setItem('dumont_last_account_id', activeAccountId);
        }
    }, [activeAccountId]);

    const loadAccounts = async () => {
        try {
            // TODO: obter userOuId do contexto de autenticação
            const userOuId = 'current';
            const data = await DumontAccountService.findAccessible(userOuId);
            setAccounts(data);
            if (data.length > 0) {
                const lastAccountId = localStorage.getItem('dumont_last_account_id');
                const hasLastAccount = data.some(a => a.id === lastAccountId);
                if (lastAccountId && hasLastAccount) {
                    setActiveAccountId(lastAccountId);
                } else {
                    setActiveAccountId(data[0].id);
                }
            }
        } catch (error) {
            console.error('Erro ao carregar contas:', error);
        }
    };

    const loadCredits = async (accountId: string) => {
        try {
            const result = await DumontStatementService.getTotalCredits(accountId);
            setTotalCredits(result.total);
        } catch (error) {
            console.error('Erro ao carregar créditos:', error);
        }
    };

    const activeAccount = accounts.find(a => a.id === activeAccountId);

    const accountOptions = accounts.map(a => ({
        value: a.id,
        label: `${a.name} (${a.organizational_unit?.name || '—'})`,
    }));

    return (
        <div className="p-6">
            <PageHeader
                title={t('home.title')}
                subtitle={t('home.subtitle')}
                action={
                    accounts.length > 0 ? (
                        <div className="flex items-center gap-3">
                            <span className="text-xs font-medium uppercase tracking-wider whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                                {t('accounts.active_account')}:
                            </span>
                            <Select
                                id="dumont-account-selector"
                                value={activeAccountId}
                                onChange={(e) => setActiveAccountId(e.target.value)}
                                options={accountOptions}
                                className="w-64"
                            />
                        </div>
                    ) : undefined
                }
            />

            {/* Stats Bar */}
            {activeAccount && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <Card>
                        <div className="flex items-center gap-4 p-4">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-indigo-500/10 border border-indigo-500/20">
                                <Building2 size={24} className="text-indigo-600" />
                            </div>
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                    {t('home.ou_label')}
                                </p>
                                <p className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                                    {activeAccount.organizational_unit?.name || '—'}
                                </p>
                            </div>
                        </div>
                    </Card>
                    <Card>
                        <div className="flex items-center gap-4 p-4">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-green-50">
                                <Coins size={24} className="text-green-600" />
                            </div>
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                    {t('home.credits_label')}
                                </p>
                                <p className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                                    {totalCredits.toLocaleString('pt-BR')}
                                </p>
                            </div>
                        </div>
                    </Card>
                </div>
            )}

            {/* Service Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card
                    id="dumont-home-chat-card"
                    padding="none"
                    className="cursor-pointer hover:-translate-y-1.5 hover:border-indigo-500/40 hover:shadow-xl transition-all duration-300 flex flex-col h-full group"
                    onClick={() => navigate(`/dumont/chat?accountId=${activeAccountId}`)}
                >
                    <div className="p-6 flex flex-col h-full justify-between flex-grow">
                        <div className="flex flex-col">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-indigo-500/10 border border-indigo-500/20 transition-all group-hover:scale-105">
                                <BotMessageSquare size={24} className="text-indigo-600" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                                {t('home.chat_card_title')}
                            </h3>
                            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                                {t('home.chat_card_desc')}
                            </p>
                        </div>
                        <span className="text-sm font-semibold text-indigo-600 flex items-center gap-1 group-hover:gap-2 transition-all">
                            {t('home.chat_card_action')} →
                        </span>
                    </div>
                </Card>

                <Card
                    id="dumont-home-statement-card"
                    padding="none"
                    className="cursor-pointer hover:-translate-y-1.5 hover:border-green-500/40 hover:shadow-xl transition-all duration-300 flex flex-col h-full group"
                    onClick={() => navigate(`/dumont/statement?accountId=${activeAccountId}`)}
                >
                    <div className="p-6 flex flex-col h-full justify-between flex-grow">
                        <div className="flex flex-col">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-green-50 border border-green-100 transition-all group-hover:scale-105">
                                <Receipt size={24} className="text-green-600" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                                {t('home.statement_card_title')}
                            </h3>
                            <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                                {t('home.statement_card_desc')}
                            </p>
                        </div>
                        <span className="text-sm font-semibold text-green-600 flex items-center gap-1 group-hover:gap-2 transition-all">
                            {t('home.statement_card_action')} →
                        </span>
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default DumontHomePage;
