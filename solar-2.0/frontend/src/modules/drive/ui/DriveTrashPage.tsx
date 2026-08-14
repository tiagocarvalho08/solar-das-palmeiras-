import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../../core/ui/PageHeader';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Button } from '../../../core/ui/Button';
import { driveApi } from '../api/driveApi';
import type { DriveFile } from '../api/driveApi';
import { Trash2, RotateCcw, FileText, Calendar, ArrowLeft, AlertCircle } from 'lucide-react';
import { formatDate } from '../../../core/utils/date';
import { Badge } from '../../../core/ui/Badge';
import { useToast } from '../../../core/ui/toast';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../../core/ui/Modal';

export const DriveTrashPage: React.FC = () => {
    const { t } = useTranslation(['drive', 'common']);
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [data, setData] = useState<DriveFile[]>([]);
    const [loading, setLoading] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{ type: 'restore' | 'purge', fileId: string } | null>(null);

    const loadTrash = async () => {
        setLoading(true);
        try {
            // Usar o endpoint geral com filtro de active=false
            const result = await driveApi.findAll({
                page: 1,
                limit: 100,
                filters: JSON.stringify({ active: 'false' })
            });
            setData(result.data);
        } catch (error) {
            addToast({ type: 'error', message: 'Erro ao carregar lixeira' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTrash();
    }, []);

    const handleRestore = async (id: string) => {
        try {
            await driveApi.update(id, { active: true });
            addToast({ type: 'success', message: 'Arquivo restaurado com sucesso' });
            loadTrash();
        } catch (error) {
            addToast({ type: 'error', message: 'Erro ao restaurar arquivo' });
        }
    };

    const handlePurge = async (id: string) => {
        try {
            await driveApi.purge([id]);
            addToast({ type: 'success', message: 'Conteúdo físico removido definitivamente' });
            loadTrash();
        } catch (error) {
            addToast({ type: 'error', message: 'Erro na purga definitiva' });
        }
    };

    const columns: ColumnDef<DriveFile>[] = [
        {
            header: t('drive:table.name'),
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 text-gray-500 rounded-lg">
                        <FileText size={20} />
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900 line-through opacity-60">{f.name}</span>
                            {f.is_purged && <Badge variant="neutral" className="text-[10px] px-1.5 py-0 uppercase">Purged</Badge>}
                        </div>
                        <span className="text-xs text-gray-500">{f.id}</span>
                    </div>
                </div>
            )
        },
        {
            header: 'Excluído em',
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                    <Calendar size={14} />
                    {f.deleted_at ? formatDate(f.deleted_at, true) : formatDate(f.updated_at, true)}
                </div>
            )
        },
        {
            header: 'Status',
            cell: (f: DriveFile) => f.is_purged ? <Badge variant="neutral">Purgado</Badge> : <Badge variant="warning">Na Storage</Badge>
        },
        {
            header: t('drive:table.actions'),
            className: 'text-right',
            cell: (f: DriveFile) => (
                <div className="flex justify-end gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={f.is_purged}
                        onClick={() => handleRestore(f.id)}
                        title={f.is_purged ? "Arquivos purgados não podem ser restaurados" : "Restaurar arquivo"}
                    >
                        <RotateCcw size={16} />
                    </Button>
                    {!f.is_purged && (
                        <Button
                            variant="danger"
                            size="sm"
                            onClick={() => setConfirmAction({ type: 'purge', fileId: f.id })}
                            title="Remover definitivamente do disco"
                        >
                            <Trash2 size={16} />
                        </Button>
                    )}
                </div>
            )
        }
    ];

    return (
        <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <PageHeader
                title="Lixeira"
                subtitle="Arquivos excluídos logicamente do sistema"
                action={
                    <Button variant="secondary" onClick={() => navigate('/drive')}>
                        <ArrowLeft size={20} className="mr-2" />
                        Voltar ao Drive
                    </Button>
                }
            />

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                {data.length === 0 && !loading ? (
                    <div className="py-12 flex flex-col items-center justify-center text-gray-500 gap-3">
                        <Trash2 size={48} className="opacity-20" />
                        <p>A lixeira está vazia</p>
                    </div>
                ) : (
                    <DataTable
                        data={data}
                        columns={columns}
                        keyExtractor={(f: DriveFile) => f.id}
                        loading={loading}
                    />
                )}
            </div>

            <Modal
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                title="Confirmar Exclusão Definitiva"
                footer={
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={() => setConfirmAction(null)}>Cancelar</Button>
                        <Button variant="danger" onClick={() => { handlePurge(confirmAction!.fileId); setConfirmAction(null); }}>Confirmar</Button>
                    </div>
                }
            >
                <div className="flex items-start gap-3">
                    <AlertCircle className="text-red-600" size={24} />
                    <p className="text-gray-700">
                        Esta ação removerá permanentemente o **arquivo físico** do storage.
                        O registro histórico permanecerá no sistema, mas sem conteúdo para download.
                    </p>
                </div>
            </Modal>
        </div>
    );
};
