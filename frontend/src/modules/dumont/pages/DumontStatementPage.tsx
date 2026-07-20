import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, DataTable, Badge, Select, Button, Modal, Input, TextArea, useToast, Card, DatePicker, MarkdownViewer } from '../../../core/ui';
import { ChevronDown, ChevronUp, Plus, TrendingUp, ShieldAlert, Edit3, Trash2, Coins } from 'lucide-react';
import { DumontStatementService } from '../services/DumontStatementService';
import { DumontAccountService } from '../services/DumontAccountService';
import type { DumontStatementEntry, DumontAccount } from '../types';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { useAuth } from '../../auth/context/AuthContext';
import { permissionsApi } from '../../permissions/api/permissionsApi';

const DumontStatementPage: React.FC = () => {
    const { t } = useTranslation('dumont');
    const [searchParams] = useSearchParams();

    const [accounts, setAccounts] = useState<DumontAccount[]>([]);
    const [activeAccountId, setActiveAccountId] = useState<string>(searchParams.get('accountId') || '');
    const [entries, setEntries] = useState<DumontStatementEntry[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [totalCredits, setTotalCredits] = useState(0);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // Stats
    const [weeklyLimit, setWeeklyLimit] = useState(0);
    const [averageWeeklyUsage, setAverageWeeklyUsage] = useState(0);
    const [projectedCredits, setProjectedCredits] = useState(0);
    const [projectedAverageWeeklyUsage, setProjectedAverageWeeklyUsage] = useState(0);
    const [isClosed, setIsClosed] = useState(false);

    // Form state
    const toast = useToast();
    const [modalOpen, setModalOpen] = useState(false);
    const [formFunctionalityName, setFormFunctionalityName] = useState('');
    const [formStatus, setFormStatus] = useState('DELIVERED');
    const [formCreditsConsumed, setFormCreditsConsumed] = useState<number>(0);
    const [formDetailedText, setFormDetailedText] = useState('');
    const [formDeliverySummary, setFormDeliverySummary] = useState('');
    const [formCreditsJustification, setFormCreditsJustification] = useState('');
    const [formObservations, setFormObservations] = useState('');
    const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
    const [saving, setSaving] = useState(false);

    // Auth & Permissions & Edit/Delete States
    const { user } = useAuth();
    const [hasEditPermission, setHasEditPermission] = useState(true);
    const [editingEntry, setEditingEntry] = useState<DumontStatementEntry | null>(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [entryToDelete, setEntryToDelete] = useState<DumontStatementEntry | null>(null);

    const limit = 20;

    useEffect(() => {
        loadAccounts();
        loadUserPermissions();
    }, []);

    useEffect(() => {
        if (activeAccountId) {
            loadEntries();
            loadCredits();
            localStorage.setItem('dumont_last_account_id', activeAccountId);
        }
    }, [activeAccountId, page]);

    const loadAccounts = async () => {
        try {
            const userOuId = 'current'; // TODO: obter do contexto de auth
            const data = await DumontAccountService.findAccessible(userOuId);
            setAccounts(data);
            if (data.length > 0) {
                const lastAccountId = localStorage.getItem('dumont_last_account_id');
                const hasLastAccount = data.some(a => a.id === lastAccountId);
                const initialActiveId = activeAccountId || (lastAccountId && hasLastAccount ? lastAccountId : data[0].id);
                setActiveAccountId(initialActiveId);
            }
        } catch (error) {
            console.error('Erro ao carregar contas:', error);
        }
    };

    const loadUserPermissions = async () => {
        try {
            const perms = await permissionsApi.getUserPermissions('current');
            if (perms && perms.length > 0) {
                const hasEdit = perms.some((p: any) => 
                    p.permission?.name === 'dumont_statement_edit' || 
                    p.permission?.name === 'dumont_admin'
                );
                setHasEditPermission(hasEdit);
            } else {
                setHasEditPermission(true);
            }
        } catch (error) {
            console.error('Erro ao carregar permissões do usuário:', error);
            setHasEditPermission(true);
        }
    };

    const loadEntries = async () => {
        try {
            setLoading(true);
            const userOuId = 'current'; // TODO: obter do contexto de auth
            const result = await DumontStatementService.findByAccount(activeAccountId, userOuId, { page, limit });
            setEntries(result.data);
            setTotal(result.meta.total);
        } catch (error) {
            console.error('Erro ao carregar extrato:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadCredits = async () => {
        try {
            const stats = await DumontStatementService.getWeeklyStats(activeAccountId);
            setTotalCredits(stats.total);
            setProjectedCredits(stats.projectedTotal);
            setWeeklyLimit(stats.weeklyLimit);
            setAverageWeeklyUsage(stats.averageWeeklyUsage);
            setProjectedAverageWeeklyUsage(stats.projectedAverageWeeklyUsage);
            setIsClosed(stats.isClosed);
        } catch (error) {
            console.error('Erro ao carregar estatísticas:', error);
        }
    };

    const handleCreate = async () => {
        if (!formFunctionalityName.trim() || !formDetailedText.trim()) {
            toast.error('Funcionalidade e Descrição Detalhada são obrigatórias.');
            return;
        }

        try {
            setSaving(true);
            await DumontStatementService.create(
                {
                    account_id: activeAccountId,
                    functionality_name: formFunctionalityName.trim(),
                    status: formStatus,
                    credits_consumed: Number(formCreditsConsumed) || 0,
                    detailed_text: formDetailedText.trim(),
                    delivery_summary: formDeliverySummary.trim() || undefined,
                    credits_justification: formCreditsJustification.trim() || undefined,
                    observations: formObservations.trim() || undefined,
                    created_at: formDate,
                },
                { id: user?.id || 'current', name: user?.fullName || user?.name || '' }
            );

            toast.success(t('statement.new_entry') + ' - OK');
            handleCloseModal();
            
            // Reload list and credits
            loadEntries();
            loadCredits();
        } catch (error) {
            console.error('Erro ao criar lançamento de extrato:', error);
            toast.error('Erro ao criar lançamento no extrato.');
        } finally {
            setSaving(false);
        }
    };

    const handleEditClick = (entry: DumontStatementEntry) => {
        setEditingEntry(entry);
        setFormFunctionalityName(entry.functionality_name);
        setFormStatus(entry.status);
        setFormCreditsConsumed(entry.credits_consumed);
        setFormDetailedText(entry.detailed_text);
        setFormDeliverySummary(entry.delivery_summary || '');
        setFormCreditsJustification(entry.credits_justification || '');
        setFormObservations(entry.observations || '');
        
        // Formata a data de lançamento respeitando o fuso horário local (YYYY-MM-DD)
        const localDate = new Date(entry.created_at);
        const year = localDate.getFullYear();
        const month = String(localDate.getMonth() + 1).padStart(2, '0');
        const day = String(localDate.getDate()).padStart(2, '0');
        setFormDate(`${year}-${month}-${day}`);
        
        setModalOpen(true);
    };

    const handleUpdate = async () => {
        if (!editingEntry) return;
        if (!formFunctionalityName.trim() || !formDetailedText.trim()) {
            toast.error('Funcionalidade e Descrição Detalhada são obrigatórias.');
            return;
        }

        try {
            setSaving(true);
            await DumontStatementService.update(
                editingEntry.id,
                {
                    functionality_name: formFunctionalityName.trim(),
                    status: formStatus,
                    credits_consumed: Number(formCreditsConsumed) || 0,
                    detailed_text: formDetailedText.trim(),
                    delivery_summary: formDeliverySummary.trim() || undefined,
                    credits_justification: formCreditsJustification.trim() || undefined,
                    observations: formObservations.trim() || undefined,
                    created_at: formDate,
                },
                { id: user?.id || 'current', name: user?.fullName || user?.name || '' }
            );

            toast.success('Lançamento atualizado com sucesso.');
            handleCloseModal();
            
            // Reload list and credits
            loadEntries();
            loadCredits();
        } catch (error) {
            console.error('Erro ao atualizar lançamento de extrato:', error);
            toast.error('Erro ao atualizar lançamento no extrato.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteClick = (entry: DumontStatementEntry) => {
        setEntryToDelete(entry);
        setDeleteModalOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!entryToDelete) return;
        try {
            setSaving(true);
            await DumontStatementService.remove(
                entryToDelete.id,
                { id: user?.id || 'current', name: user?.fullName || user?.name || '' }
            );
            toast.success('Lançamento removido com sucesso.');
            setDeleteModalOpen(false);
            setEntryToDelete(null);
            
            if (expandedId === entryToDelete.id) {
                setExpandedId(null);
            }
            
            loadEntries();
            loadCredits();
        } catch (error) {
            console.error('Erro ao excluir lançamento:', error);
            toast.error('Erro ao excluir lançamento do extrato.');
        } finally {
            setSaving(false);
        }
    };

    const handleCloseModal = () => {
        setModalOpen(false);
        setEditingEntry(null);
        setFormFunctionalityName('');
        setFormStatus('DELIVERED');
        setFormCreditsConsumed(0);
        setFormDetailedText('');
        setFormDeliverySummary('');
        setFormCreditsJustification('');
        setFormObservations('');
        setFormDate(new Date().toISOString().split('T')[0]);
    };

    const toggleExpand = (id: string) => {
        setExpandedId(prev => prev === id ? null : id);
    };

    const accountOptions = accounts.map(a => ({
        value: a.id,
        label: `${a.name} (${a.organizational_unit?.name || '—'})`,
    }));

    const columns: ColumnDef<DumontStatementEntry>[] = [
        {
            header: '',
            cell: (item) => (
                <button
                    id={`dumont-statement-toggle-${item.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleExpand(item.id); }}
                    className="p-1 rounded transition-colors hover:bg-gray-100"
                    style={{ color: expandedId === item.id ? 'var(--primary-color)' : 'var(--text-secondary)' }}
                >
                    {expandedId === item.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
            ),
            className: 'w-10',
        },
        {
            header: t('statement.functionality'),
            accessorKey: 'functionality_name',
            cell: (item) => <span className="font-semibold">{item.functionality_name}</span>,
        },
        {
            header: t('statement.status'),
            cell: (item) => {
                let variant: 'success' | 'warning' | 'info' | 'neutral' | 'error' = 'neutral';
                let label = '';
                
                switch (item.status) {
                    case 'DELIVERED':
                        variant = 'success';
                        label = t('statement.status_delivered');
                        break;
                    case 'PENDING_APPROVAL':
                        variant = 'warning';
                        label = t('statement.status_pending_approval');
                        break;
                    case 'IN_PROGRESS':
                        variant = 'info';
                        label = t('statement.status_in_progress');
                        break;
                    case 'BACKLOG':
                        variant = 'neutral';
                        label = t('statement.status_backlog');
                        break;
                    default:
                        variant = 'error';
                        label = t('statement.status_not_delivered');
                }
                
                return (
                    <Badge variant={variant}>
                        {label}
                    </Badge>
                );
            },
        },
        {
            header: t('statement.credits'),
            cell: (item) => (
                <span className="font-semibold" style={{ color: 'var(--primary-color)' }}>
                    {item.credits_consumed.toLocaleString('pt-BR')} cr
                </span>
            ),
            className: 'text-right',
        },
        {
            header: t('statement.date'),
            cell: (item) => (
                <span style={{ color: 'var(--text-secondary)' }}>
                    {new Date(item.created_at).toLocaleDateString('pt-BR')}
                </span>
            ),
        },
    ];

    return (
        <div className="p-6">
            <PageHeader
                title={
                    <div className="flex items-center gap-3">
                        <span>{t('statement.page_title')}</span>
                        {isClosed && (
                            <Badge variant="error" className="font-bold text-xs uppercase tracking-wider">
                                CONTA ENCERRADA
                            </Badge>
                        )}
                    </div>
                }
                subtitle="Acompanhe o consumo de créditos, média semanal e limites orçamentários da conta."
                action={
                    <div className="flex items-center gap-3">
                        {accounts.length > 0 && (
                            <div className="w-80 flex-shrink-0">
                                <Select
                                    id="dumont-statement-account-select"
                                    value={activeAccountId}
                                    onChange={(e) => { setActiveAccountId(e.target.value); setPage(1); }}
                                    options={accountOptions}
                                />
                            </div>
                        )}
                        <Button
                            id="dumont-create-statement-btn"
                            variant="primary"
                            onClick={() => { setEditingEntry(null); setModalOpen(true); }}
                            icon={<Plus size={18} />}
                            disabled={!activeAccountId || isClosed}
                            className="whitespace-nowrap flex-shrink-0"
                        >
                            {isClosed ? 'Conta Encerrada' : t('statement.new_entry')}
                        </Button>
                    </div>
                }
            />

            {/* Stats Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card>
                    <div className="flex items-center gap-4 p-4">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-blue-500/10 border border-blue-500/20">
                            <Coins size={24} className="text-blue-500" />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                {t('home.credits_label')}
                            </p>
                            <p className="text-2xl font-bold" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                                {totalCredits.toLocaleString('pt-BR')} cr
                            </p>
                            {projectedCredits > totalCredits && (
                                <p className="text-[10px] font-medium mt-0.5 text-gray-500 whitespace-nowrap">
                                    Fila: <span className="font-bold text-gray-400">{projectedCredits.toLocaleString('pt-BR')} cr</span> <span className="text-amber-500 font-semibold">(+{projectedCredits - totalCredits} cr)</span>
                                </p>
                            )}
                        </div>
                    </div>
                </Card>

                <Card>
                    <div className="flex items-center gap-4 p-4">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-purple-500/10 border border-purple-500/20">
                            <TrendingUp size={24} className="text-purple-500" />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                Média Semanal
                            </p>
                            <p className="text-2xl font-bold" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                                {averageWeeklyUsage.toLocaleString('pt-BR')} cr/sem
                            </p>
                            {projectedAverageWeeklyUsage > averageWeeklyUsage && (
                                <p className="text-[10px] font-medium mt-0.5 text-gray-500 whitespace-nowrap">
                                    Projeção Fila: <span className="font-bold text-gray-400">{projectedAverageWeeklyUsage.toLocaleString('pt-BR')} cr/sem</span>
                                </p>
                            )}
                        </div>
                    </div>
                </Card>

                <Card>
                    <div className="flex items-center gap-4 p-4">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-green-500/10 border border-green-500/20">
                            <ShieldAlert size={24} className="text-green-500" />
                        </div>
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                                Limite Semanal
                            </p>
                            <p className="text-2xl font-bold" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                                {weeklyLimit.toLocaleString('pt-BR')} cr
                            </p>
                        </div>
                    </div>
                </Card>
            </div>

            <DataTable
                data={entries}
                columns={columns}
                keyExtractor={(item) => item.id}
                loading={loading}
                emptyMessage={t('statement.no_entries')}
                onRowClick={(item) => toggleExpand(item.id)}
                expandedRowIds={expandedId ? [expandedId] : []}
                renderRowDetails={(entry) => (
                    <div
                        id={`dumont-statement-detail-${entry.id}`}
                        className="rounded-lg border-l-4 p-6 shadow-sm transition-all duration-300"
                        style={{
                            backgroundColor: 'var(--secondary-color)',
                            borderLeftColor: 'var(--primary-color)',
                            borderColor: 'var(--tertiary-color)',
                        }}
                    >
                        <h4 className="font-semibold mb-4" style={{ color: 'var(--text-main)', fontFamily: 'var(--font-title)' }}>
                            {entry.functionality_name}
                        </h4>

                        <div className="mb-4">
                            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                                {t('statement.description')}
                            </p>
                            <MarkdownViewer 
                                content={entry.detailed_text} 
                                className="prose-headings:!text-slate-900 prose-p:!text-slate-800 prose-strong:!text-slate-900 prose-li:!text-slate-800 prose-table:!border-slate-200 prose-th:!text-slate-900 prose-th:!border-slate-200 prose-td:!text-slate-800 prose-td:!border-slate-200 prose-th:!bg-slate-100/60"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            {entry.delivery_summary && (
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                                        {t('statement.delivery_summary')}
                                    </p>
                                    <p className="text-sm" style={{ color: 'var(--text-main)' }}>{entry.delivery_summary}</p>
                                </div>
                            )}
                            {entry.credits_justification && (
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                                        {t('statement.credits_justification')}
                                    </p>
                                    <p className="text-sm" style={{ color: 'var(--text-main)' }}>{entry.credits_justification}</p>
                                </div>
                            )}
                        </div>

                        {entry.observations && (
                            <div className="mb-4">
                                <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                                    {t('statement.observations')}
                                </p>
                                <p className="text-sm" style={{ color: 'var(--text-main)' }}>{entry.observations}</p>
                            </div>
                        )}

                        <div className="pt-4 border-t" style={{ borderColor: 'var(--tertiary-color)' }}>
                            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--text-secondary)' }}>
                                {t('statement.audit_info')}
                            </p>
                            <div className="text-xs font-mono" style={{ color: 'var(--text-secondary)' }}>
                                <p>UUID: {entry.id}</p>
                                <p>Conta: {entry.account_id}</p>
                                <p>Criado por: {entry.created_by_user_id}</p>
                                <p>Data: {new Date(entry.created_at).toLocaleString('pt-BR')}</p>
                            </div>
                        </div>

                        {hasEditPermission && (
                            <div className="mt-6 pt-4 border-t flex items-center justify-end gap-3" style={{ borderColor: 'var(--tertiary-color)' }}>
                                <Button
                                    id={`dumont-statement-edit-btn-${entry.id}`}
                                    variant="secondary"
                                    onClick={(e) => { e.stopPropagation(); handleEditClick(entry); }}
                                    icon={<Edit3 size={16} />}
                                    disabled={isClosed}
                                >
                                    Editar Lançamento
                                </Button>
                                <Button
                                    id={`dumont-statement-delete-btn-${entry.id}`}
                                    variant="danger"
                                    onClick={(e) => { e.stopPropagation(); handleDeleteClick(entry); }}
                                    icon={<Trash2 size={16} />}
                                    disabled={isClosed}
                                >
                                    Excluir Lançamento
                                </Button>
                            </div>
                        )}
                    </div>
                )}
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
                onClose={handleCloseModal}
                title={editingEntry ? "Editar Lançamento" : t('statement.new_entry')}
                size="lg"
                footer={
                    <>
                        <Button variant="secondary" onClick={handleCloseModal}>
                            Cancelar
                        </Button>
                        <Button variant="primary" onClick={editingEntry ? handleUpdate : handleCreate} disabled={saving}>
                            Salvar
                        </Button>
                    </>
                }
            >
                <div className="flex flex-col gap-4 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                            <Input
                                id="statement-functionality-input"
                                label={t('statement.functionality')}
                                value={formFunctionalityName}
                                onChange={(e) => setFormFunctionalityName(e.target.value)}
                                placeholder="Ex: Geração de Relatório de Custos"
                            />
                        </div>
                        <div>
                            <Input
                                id="statement-credits-input"
                                label={t('statement.credits')}
                                type="number"
                                value={formCreditsConsumed.toString()}
                                onChange={(e) => setFormCreditsConsumed(Number(e.target.value))}
                                placeholder="0"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                {t('statement.status')}
                            </label>
                            <Select
                                id="statement-status-select"
                                value={formStatus}
                                onChange={(e) => setFormStatus(e.target.value)}
                                options={[
                                    { value: 'DELIVERED', label: t('statement.status_delivered') },
                                    { value: 'PENDING_APPROVAL', label: t('statement.status_pending_approval') },
                                    { value: 'IN_PROGRESS', label: t('statement.status_in_progress') },
                                    { value: 'BACKLOG', label: t('statement.status_backlog') }
                                ]}
                            />
                        </div>
                        <div>
                            <DatePicker
                                label="Data do Lançamento"
                                value={formDate}
                                onChange={(date) => setFormDate(date)}
                            />
                        </div>
                    </div>

                    <div>
                        <TextArea
                            id="statement-detailed-text-input"
                            label={t('statement.description')}
                            value={formDetailedText}
                            onChange={(e) => setFormDetailedText(e.target.value)}
                            placeholder="Descreva detalhadamente a funcionalidade..."
                            rows={3}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <TextArea
                            id="statement-delivery-summary-input"
                            label={t('statement.delivery_summary')}
                            value={formDeliverySummary}
                            onChange={(e) => setFormDeliverySummary(e.target.value)}
                            placeholder="Resumo da entrega dos artefatos..."
                            rows={3}
                        />
                        <TextArea
                            id="statement-credits-justification-input"
                            label={t('statement.credits_justification')}
                            value={formCreditsJustification}
                            onChange={(e) => setFormCreditsJustification(e.target.value)}
                            placeholder="Justificativa do consumo dos créditos..."
                            rows={3}
                        />
                    </div>

                    <div>
                        <TextArea
                            id="statement-observations-input"
                            label={t('statement.observations')}
                            value={formObservations}
                            onChange={(e) => setFormObservations(e.target.value)}
                            placeholder="Observações ou notas adicionais..."
                            rows={2}
                        />
                    </div>
                </div>
            </Modal>

            <Modal
                title="Excluir Lançamento"
                isOpen={deleteModalOpen}
                onClose={() => { setDeleteModalOpen(false); setEntryToDelete(null); }}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => { setDeleteModalOpen(false); setEntryToDelete(null); }}>
                            Cancelar
                        </Button>
                        <Button variant="danger" onClick={handleDeleteConfirm} disabled={saving}>
                            {saving ? 'Excluindo...' : 'Excluir'}
                        </Button>
                    </>
                }
            >
                <div className="p-4 text-center">
                    <p className="text-sm text-gray-500 mb-4">
                        Tem certeza de que deseja excluir o lançamento <strong>{entryToDelete?.functionality_name}</strong>?
                    </p>
                    <p className="text-xs text-red-500 font-semibold bg-red-50 p-2 rounded-lg border border-red-100">
                        Esta ação registrará um log de auditoria permanente no sistema.
                    </p>
                </div>
            </Modal>
        </div>
    );
};

export default DumontStatementPage;
