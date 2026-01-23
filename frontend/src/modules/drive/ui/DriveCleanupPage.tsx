import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../../core/ui/PageHeader';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { driveApi } from '../api/driveApi';
import type { DriveFile } from '../api/driveApi';
import { Trash2, AlertTriangle, Calendar, ArrowLeft, ShieldAlert } from 'lucide-react';
import { formatDate } from '../../../core/utils/date';
import { Badge } from '../../../core/ui/Badge';
import { useToast } from '../../../core/ui/toast';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../../core/ui/Modal';

export const DriveCleanupPage: React.FC = () => {
    const { t } = useTranslation(['drive', 'common']);
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [data, setData] = useState<DriveFile[]>([]);
    const [loading, setLoading] = useState(false);
    const [days, setDays] = useState(30);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [purging, setPurging] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

    const loadCandidates = async () => {
        setLoading(true);
        try {
            const result = await driveApi.getCleanupCandidates(days);
            setData(result);
        } catch (error) {
            addToast({ type: 'error', message: 'Erro ao carregar candidatos' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCandidates();
    }, [days]);

    const handlePurge = async () => {
        if (selectedIds.length === 0) return;
        setIsConfirmModalOpen(true);
    };

    const confirmPurge = async () => {
        setIsConfirmModalOpen(false);
        setPurging(true);
        try {
            const count = await driveApi.purge(selectedIds);
            addToast({ type: 'success', message: `${count} arquivos purgados com sucesso.` });
            setSelectedIds([]);
            loadCandidates();
        } catch (error) {
            addToast({ type: 'error', message: 'Erro ao processar limpeza' });
        } finally {
            setPurging(false);
        }
    };

    const columns: ColumnDef<DriveFile>[] = [
        {
            header: '',
            cell: (f: DriveFile) => (
                <input
                    type="checkbox"
                    checked={selectedIds.includes(f.id)}
                    onChange={(e) => {
                        if (e.target.checked) setSelectedIds([...selectedIds, f.id]);
                        else setSelectedIds(selectedIds.filter(id => id !== f.id));
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
            )
        },
        {
            header: t('drive:table.name'),
            cell: (f: DriveFile) => (
                <div className="flex flex-col">
                    <span className="font-medium text-gray-900">{f.name}</span>
                    <span className="text-xs text-gray-500">{f.id}</span>
                </div>
            )
        },
        {
            header: 'Último Acesso',
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                    <Calendar size={14} />
                    {f.last_accessed_at ? formatDate(f.last_accessed_at as any, true) : 'Nunca acessado'}
                </div>
            )
        },
        {
            header: 'Criado em',
            cell: (f: DriveFile) => formatDate(f.created_at, true)
        },
        {
            header: 'Status',
            cell: (f: DriveFile) => f.is_purged ? <Badge variant="neutral">Purgado</Badge> : <Badge variant="success">No Storage</Badge>
        }
    ];

    return (
        <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <PageHeader
                title="Limpeza de Storage"
                subtitle="Gerenciamento de purga física de arquivos inativos"
                action={
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={() => navigate('/drive/trash')}>
                            <Trash2 size={20} className="mr-2" />
                            Ver Lixeira
                        </Button>
                        <Button variant="secondary" onClick={() => navigate('/drive')}>
                            <ArrowLeft size={20} className="mr-2" />
                            Voltar
                        </Button>
                        <Button
                            variant="danger"
                            disabled={selectedIds.length === 0 || purging}
                            onClick={handlePurge}
                        >
                            <Trash2 size={20} className="mr-2" />
                            {purging ? 'Limpando...' : `Purgar ${selectedIds.length} Selecionados`}
                        </Button>
                    </div>
                }
            />

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex gap-4 items-start animate-in slide-in-from-top duration-500">
                <div className="p-2 bg-yellow-100 text-yellow-700 rounded-lg shrink-0">
                    <ShieldAlert size={20} />
                </div>
                <div>
                    <h4 className="font-semibold text-yellow-900">Gerenciamento de Ciclo de Vida</h4>
                    <p className="text-sm text-yellow-800 mb-2">
                        Arquivos que foram apagados da listagem principal são movidos para a <strong>Lixeira</strong>, onde permanecem disponíveis para recuperação antes de serem removidos definitivamente do storage.
                    </p>
                    <p className="text-sm text-yellow-800">
                        Se você precisa recuperar um arquivo excluído acidentalmente ou conferir o que foi removido, <button onClick={() => navigate('/drive/trash')} className="underline font-bold hover:text-yellow-600">clique aqui</button>.
                    </p>
                    <hr className="my-3 border-yellow-200" />
                    <p className="text-sm text-yellow-800">
                        A <strong>Limpeza de Storage</strong> abaixo remove permanentemente o conteúdo físico do servidor para liberar espaço.
                        Uma vez purgado, o arquivo <strong>não poderá mais ser recuperado</strong>, embora seu histórico de versões e metadados permaneçam no sistema como registro.
                    </p>
                </div>
            </div>

            <div className="flex flex-col gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">Inativo há mais de (dias):</label>
                        <Input
                            type="number"
                            value={days}
                            onChange={(e) => setDays(parseInt(e.target.value) || 0)}
                            className="w-32"
                        />
                    </div>
                    <div className="mt-6">
                        <Badge variant="neutral">{data.length} candidatos encontrados</Badge>
                    </div>
                </div>

                <DataTable
                    data={data}
                    columns={columns}
                    keyExtractor={(f: DriveFile) => f.id}
                    loading={loading}
                />
            </div>

            <Modal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                title="Confirmar Purga"
                footer={
                    <div className="flex gap-3">
                        <Button variant="secondary" onClick={() => setIsConfirmModalOpen(false)}>
                            Cancelar
                        </Button>
                        <Button variant="danger" onClick={confirmPurge}>
                            {purging ? 'Processando...' : 'Confirmar Purga'}
                        </Button>
                    </div>
                }
            >
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 text-red-600">
                        <AlertTriangle size={24} />
                        <span className="font-bold text-lg">Ação Irreversível!</span>
                    </div>
                    <p className="text-gray-700">
                        Você está prestes a apagar os <strong>ARQUIVOS FÍSICOS</strong> de <strong>{selectedIds.length}</strong> itens selecionados.
                    </p>
                    <p className="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg border border-gray-100 italic">
                        "O registro no banco de dados e o histórico serão mantidos, mas o conteúdo do arquivo será removido permanentemente do storage e não poderá mais ser recuperado."
                    </p>
                </div>
            </Modal>
        </div>
    );
};
