import React, { useEffect, useState, useCallback } from 'react';
import { PageHeader, Card, DataTable, Badge, Button, useToast, Modal } from '../../../core/ui';
import type { ColumnDef } from '../../../core/ui/DataTable';
import SftpImportService from '../services/SftpImportService';
import type { SftpFile } from '../services/SftpImportService';
import { useTranslation } from 'react-i18next';
import { RefreshCcw, AlertCircle, Download } from 'lucide-react';
import { format } from 'date-fns';

const SftpDashboardPage: React.FC = () => {
    const { t } = useTranslation();
    const { addToast } = useToast();
    const [files, setFiles] = useState<SftpFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [scanning, setScanning] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [serverConnected, setServerConnected] = useState<boolean | null>(null);
    const [selectedError, setSelectedError] = useState<{ filename: string; error: string } | null>(null);
    const limit = 10;

    const loadFiles = useCallback(async () => {
        setLoading(true);
        try {
            const [result, statusResult] = await Promise.all([
                SftpImportService.getFiles(page, limit),
                SftpImportService.getStatus().catch(() => ({ isConnected: false }))
            ]);
            setFiles(result.data);
            setTotal(result.meta.total);
            setServerConnected(statusResult.isConnected);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : t('sftp:errors.load_failed');
            addToast({ type: 'error', message });
        } finally {
            setLoading(false);
        }
    }, [page, limit, addToast, t]);

    const handleScan = async () => {
        setScanning(true);
        try {
            await SftpImportService.triggerScan();
            addToast({ type: 'success', message: t('sftp:scan_triggered_msg') });
            setTimeout(loadFiles, 2000); // Aguarda um pouco para os jobs serem criados
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : t('sftp:errors.scan_failed');
            addToast({ type: 'error', message });
        } finally {
            setScanning(false);
        }
    };

    useEffect(() => {
        loadFiles();
    }, [loadFiles]);

    const successCount = files.filter(f => f.status === 'SUCCESS').length;
    const successRate = files.length > 0 ? Math.round((successCount / files.length) * 100) : 0;

    const columns: ColumnDef<SftpFile>[] = [
        {
            header: t('sftp:table.date'),
            cell: (row: SftpFile) => format(new Date(row.created_at), 'dd/MM/yyyy HH:mm'),
        },
        {
            header: t('sftp:table.filename'),
            accessorKey: 'filename',
        },
        {
            header: t('sftp:table.status'),
            cell: (row: SftpFile) => {
                const statusMap: Record<string, { color: 'info' | 'warning' | 'success' | 'error'; label: string }> = {
                    PENDING: { color: 'info', label: t('sftp:status.pending') },
                    PROCESSING: { color: 'warning', label: t('sftp:status.processing') },
                    SUCCESS: { color: 'success', label: t('sftp:status.success') },
                    ERROR: { color: 'error', label: t('sftp:status.error') },
                };
                const config = statusMap[row.status] || { color: 'info' as const, label: row.status };
                return <Badge variant={config.color}>{config.label}</Badge>;
            },
        },
        {
            header: t('sftp:table.actions'),
            cell: (row: SftpFile) => (
                <div className="flex gap-2">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        icon={<Download size={16} />} 
                        onClick={() => {
                            SftpImportService.downloadFile(row.id, row.filename).catch(() => {
                                addToast({ type: 'error', message: 'Erro ao baixar arquivo do SFTP' });
                            });
                        }} 
                    />
                    {row.status === 'ERROR' && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            icon={<AlertCircle size={16} className="text-red-500" />} 
                            onClick={() => setSelectedError({ filename: row.filename, error: row.error_message || 'Erro desconhecido' })}
                        />
                    )}
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                title={t('sftp:dashboard.title')}
                subtitle={t('sftp:dashboard.description')}
                action={
                    <Button
                        onClick={handleScan}
                        loading={scanning}
                        icon={<RefreshCcw size={18} />}
                    >
                        {t('sftp:actions.scan_now')}
                    </Button>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6">
                    <span className="text-sm text-gray-500 uppercase tracking-wider">{t('sftp:stats.total_files')}</span>
                    <div className="text-3xl font-bold mt-2">{total}</div>
                </Card>
                <Card className="p-6">
                    <span className="text-sm text-gray-500 uppercase tracking-wider">{t('sftp:stats.success_rate')}</span>
                    <div className="text-3xl font-bold mt-2 text-green-500">{successRate}%</div>
                </Card>
                <Card className="p-6">
                    <span className="text-sm text-gray-500 uppercase tracking-wider">{t('sftp:stats.active_server')}</span>
                    <div className="text-lg font-semibold mt-2 flex items-center gap-2">
                        {serverConnected === null ? (
                            <div className="w-2 h-2 rounded-full bg-gray-400" />
                        ) : serverConnected ? (
                            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
                        ) : (
                            <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                        )}
                        {serverConnected === null ? 'Verificando...' : serverConnected ? 'Conectado' : 'Desconectado'}
                    </div>
                </Card>
            </div>

            <Card>
                <DataTable<SftpFile>
                    columns={columns}
                    data={files}
                    loading={loading}
                    keyExtractor={(item: SftpFile) => item.id}
                    pagination={{
                        total,
                        page,
                        limit,
                        onNext: () => setPage(p => p + 1),
                        onPrev: () => setPage(p => Math.max(1, p - 1)),
                    }}
                />
            </Card>

            <Modal
                isOpen={!!selectedError}
                onClose={() => setSelectedError(null)}
                title={`Erro no arquivo: ${selectedError?.filename}`}
            >
                <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-800 break-all font-mono text-sm">
                    {selectedError?.error}
                </div>
                <div className="mt-4 flex justify-end">
                    <Button onClick={() => setSelectedError(null)}>Fechar</Button>
                </div>
            </Modal>
        </div>
    );
};

export default SftpDashboardPage;
