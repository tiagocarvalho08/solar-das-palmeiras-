import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, DataTable, Button, Modal, Input, Badge, useToast } from '../../../core/ui';
import { AsyncSelect } from '../../../core/ui/AsyncSelect';
import { Plus, Edit } from 'lucide-react';
import { DumontAccountService } from '../services/DumontAccountService';
import { apiClient } from '../../../core/api/apiClient';
import type { DumontAccount } from '../types';
import type { ColumnDef } from '../../../core/ui/DataTable';

const DumontAccountAdminPage: React.FC = () => {
    const { t } = useTranslation('dumont');
    const toast = useToast();

    const [accounts, setAccounts] = useState<DumontAccount[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);

    // Form state
    const [formName, setFormName] = useState('');
    const [selectedOu, setSelectedOu] = useState<{ value: string; label: string } | null>(null);
    const [saving, setSaving] = useState(false);

    // New limit/closure fields
    const [formStartDate, setFormStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [formWeeklyLimit, setFormWeeklyLimit] = useState<number>(0);
    const [formEndDate, setFormEndDate] = useState('');

    // Editing mode state
    const [editingAccount, setEditingAccount] = useState<DumontAccount | null>(null);

    const limit = 20;

    useEffect(() => {
        loadAccounts();
    }, [page]);

    const loadAccounts = async () => {
        try {
            setLoading(true);
            const result = await DumontAccountService.findAll({ page, limit });
            setAccounts(result.data);
            setTotal(result.meta.total);
        } catch (error) {
            console.error('Erro ao carregar contas:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleNewAccountClick = () => {
        setEditingAccount(null);
        setFormName('');
        setSelectedOu(null);
        setFormStartDate(new Date().toISOString().split('T')[0]);
        setFormWeeklyLimit(0);
        setFormEndDate('');
        setModalOpen(true);
    };

    const handleEditClick = (account: DumontAccount) => {
        setEditingAccount(account);
        setFormName(account.name);
        setSelectedOu(account.organizational_unit ? {
            value: account.organizational_unit.id,
            label: `${account.organizational_unit.name} (${account.organizational_unit.code})`
        } : null);
        setFormStartDate(account.start_date ? account.start_date.split('T')[0] : new Date().toISOString().split('T')[0]);
        setFormWeeklyLimit(account.weekly_credits_limit || 0);
        setFormEndDate(account.end_date ? account.end_date.split('T')[0] : '');
        setModalOpen(true);
    };

    const handleSave = async () => {
        if (!formName.trim() || !selectedOu) {
            toast.error(t('accounts.name') + ' e ' + t('accounts.ou') + ' são obrigatórios.');
            return;
        }

        try {
            setSaving(true);
            const payload = {
                name: formName.trim(),
                organizational_unit_id: selectedOu.value,
                start_date: formStartDate,
                weekly_credits_limit: Number(formWeeklyLimit) || 0,
                end_date: formEndDate ? formEndDate : null,
            };

            if (editingAccount) {
                await DumontAccountService.update(editingAccount.id, payload);
                toast.success('Conta atualizada com sucesso!');
            } else {
                await DumontAccountService.create(payload);
                toast.success(t('accounts.save') + ' - OK');
            }

            setModalOpen(false);
            setFormName('');
            setSelectedOu(null);
            setFormStartDate(new Date().toISOString().split('T')[0]);
            setFormWeeklyLimit(0);
            setFormEndDate('');
            setEditingAccount(null);
            loadAccounts();
        } catch (error) {
            toast.error(editingAccount ? 'Erro ao atualizar conta.' : 'Erro ao criar conta.');
        } finally {
            setSaving(false);
        }
    };

    const loadOuOptions = useCallback(async (search: string) => {
        const response = await apiClient.get('/organizational-units', {
            params: { q: search, limit: 20 },
        });
        return (response.data.data || []).map((ou: any) => ({
            value: ou.id,
            label: `${ou.name} (${ou.code})`,
        }));
    }, []);

    const columns: ColumnDef<DumontAccount>[] = [
        {
            header: t('accounts.name'),
            accessorKey: 'name',
            cell: (item) => <span className="font-semibold">{item.name}</span>,
        },
        {
            header: t('accounts.ou'),
            cell: (item) => (
                <Badge variant="info">
                    {item.organizational_unit?.name || '—'}
                </Badge>
            ),
        },
        {
            header: t('accounts.uuid'),
            cell: (item) => (
                <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {item.id}
                </span>
            ),
        },
        {
            header: t('accounts.created_at'),
            cell: (item) => (
                <span style={{ color: 'var(--text-secondary)' }}>
                    {new Date(item.created_at).toLocaleDateString('pt-BR')}
                </span>
            ),
        },
        {
            header: 'Ações',
            cell: (item) => (
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleEditClick(item)}
                    icon={<Edit size={14} />}
                >
                    Editar
                </Button>
            ),
            className: 'w-24 text-center',
        },
    ];

    return (
        <div className="p-6">
            <PageHeader
                title={t('accounts.page_title')}
                action={
                    <Button
                        id="dumont-create-account-btn"
                        variant="primary"
                        onClick={handleNewAccountClick}
                        icon={<Plus size={18} />}
                    >
                        {t('accounts.new_account')}
                    </Button>
                }
            />

            <DataTable
                data={accounts}
                columns={columns}
                keyExtractor={(item) => item.id}
                loading={loading}
                emptyMessage={t('statement.no_entries')}
                pagination={{
                    page,
                    total,
                    limit,
                    onNext: () => setPage(p => p + 1),
                    onPrev: () => setPage(p => Math.max(1, p - 1)),
                }}
            />

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingAccount ? 'Editar Conta Dumont' : t('accounts.create_modal_title')}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setModalOpen(false)}>
                            {t('accounts.cancel')}
                        </Button>
                        <Button variant="primary" onClick={handleSave} disabled={saving}>
                            {editingAccount ? 'Atualizar Conta' : t('accounts.save')}
                        </Button>
                    </>
                }
            >
                <div className="flex flex-col gap-4 pb-44" style={{ minHeight: '380px' }}>
                    <Input
                        id="dumont-account-name-input"
                        label={t('accounts.name')}
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="Ex: Conta Enterprise - Filial Sul"
                    />
                    <AsyncSelect<{ value: string; label: string }>
                        label={t('accounts.ou')}
                        loadOptions={loadOuOptions}
                        value={selectedOu}
                        onChange={(val) => setSelectedOu(val)}
                        getOptionLabel={(option) => option.label}
                        getOptionValue={(option) => option.value}
                        placeholder="Buscar Unidade Organizacional..."
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            id="dumont-account-start-date-input"
                            label="Data de Início"
                            type="date"
                            value={formStartDate}
                            onChange={(e) => setFormStartDate(e.target.value)}
                        />
                        <Input
                            id="dumont-account-weekly-limit-input"
                            label="Créditos Semanais"
                            type="number"
                            value={formWeeklyLimit.toString()}
                            onChange={(e) => setFormWeeklyLimit(Number(e.target.value))}
                            placeholder="Ex: 5000"
                        />
                    </div>
                    
                    <Input
                        id="dumont-account-end-date-input"
                        label="Data de Encerramento (Opcional)"
                        type="date"
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                    />

                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {t('accounts.ou_hint')}
                    </p>
                </div>
            </Modal>
        </div>
    );
};

export default DumontAccountAdminPage;
