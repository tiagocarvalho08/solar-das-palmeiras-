
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { portalApi } from '../api/portalApi';
import { Button, DataTable, useToast, ConfirmDialog, Badge } from '../../../core/ui';
import { extractErrorMessage } from '../../../core/utils/error';
import { ArrowLeft, Clock, RotateCcw, Eye } from 'lucide-react';
import { format } from 'date-fns';

export const PortalHistory = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { t } = useTranslation(['portal', 'common']);
    const { success, error: toastError } = useToast();

    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [restoreId, setRestoreId] = useState<string | null>(null);

    useEffect(() => {
        loadHistory();
    }, [id]);

    const loadHistory = async () => {
        try {
            setLoading(true);
            const { data } = await portalApi.getHistory(id!);
            setHistory(data);
        } catch (err) {
            console.error(err);
            toastError('Erro ao carregar histórico');
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async () => {
        if (!restoreId) return;
        try {
            await portalApi.restoreVersion(restoreId);
            success('Versão restaurada com sucesso! Uma nova versão foi criada.');
            setRestoreId(null);
            loadHistory(); // Reload to see new version
        } catch (err) {
            toastError(extractErrorMessage(err, t));
        }
    };

    const columns = [
        {
            header: 'Versão',
            accessor: 'version_number',
            cell: (row: any) => <Badge variant="info">v{row.version_number}</Badge>
        },
        {
            header: 'Data',
            accessor: 'created_at',
            cell: (row: any) => format(new Date(row.created_at), 'dd/MM/yyyy HH:mm')
        },
        {
            header: 'Responsável',
            accessor: 'created_by_user_name',
        },
        {
            header: 'Ações',
            accessor: 'actions',
            cell: (row: any) => (
                <div className="flex gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(`/portal/history-preview/${row.id}`, '_blank')}
                        title="Visualizar esta versão"
                    >
                        <Eye className="w-4 h-4 mr-1" /> Ver
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="text-orange-600 border-orange-200 hover:bg-orange-50"
                        onClick={() => setRestoreId(row.id)}
                        title="Restaurar esta versão"
                    >
                        <RotateCcw className="w-4 h-4 mr-1" /> Restaurar
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6">
            <div className="mb-6 flex items-center gap-4">
                <Button variant="ghost" onClick={() => navigate('/portal')}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                </Button>
                <div>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Clock className="w-6 h-6 text-gray-400" />
                        Histórico de Versões
                    </h1>
                    <p className="text-gray-500 text-sm">Gerencie as versões anteriores desta página</p>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={history}
                loading={loading}
                emptyMessage="Nenhum histórico encontrado."
                keyExtractor={(item) => item.id}
            />

            <ConfirmDialog
                isOpen={!!restoreId}
                title="Confirmar Restauração"
                description="Tem certeza que deseja restaurar esta versão? A versão atual será substituída e uma nova versão será criada no histórico."
                confirmLabel="Sim, Restaurar"
                onConfirm={handleRestore}
                onCancel={() => setRestoreId(null)}
                variant="danger"
            />
        </div>
    );
};
