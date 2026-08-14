import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../core/ui/PageHeader';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { driveApi } from '../api/driveApi';
import type { DriveFile, DriveFileVersion } from '../api/driveApi';
import { Eye, History, Download, Search, FileText, Calendar, PlusCircle, Trash2, ShieldAlert, Wind, Edit2, Copy } from 'lucide-react';
import { formatDate } from '../../../core/utils/date';
import { Badge } from '../../../core/ui/Badge';
import { VersionHistoryModal } from './components/VersionHistoryModal';
import { Modal } from '../../../core/ui/Modal';
import { Select } from '../../../core/ui/Select';
import { useToast } from '../../../core/ui/toast';
import { extractErrorMessage } from '../../../core/utils/error';
import { apiClient } from '../../../core/api/apiClient';

export const DriveListPage: React.FC = () => {
    const { t } = useTranslation(['drive', 'common']);
    const navigate = useNavigate();
    const [data, setData] = useState<DriveFile[]>([]);
    const [loading, setLoading] = useState(false);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [search, setSearch] = useState('');
    const { addToast } = useToast();

    // Modais
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState<DriveFile | null>(null);
    const [previewFile, setPreviewFile] = useState<{ id: string, version?: number, mime: string, name: string } | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

    // Form states
    const [uploadData, setUploadData] = useState({ name: '', description: '', access_type: 'restricted', file: null as File | null });
    const [editData, setEditData] = useState({ name: '', description: '', access_type: 'restricted' as 'public' | 'restricted', metadata: '' });

    const handleCopyLink = (file: DriveFile) => {
        const url = `${window.location.origin}${driveApi.getDownloadUrl(file.id, file.lastVersion?.version_number, true)}`;
        navigator.clipboard.writeText(url);
        addToast({ type: 'success', message: 'Link de visualização copiado (abrirá no navegador)' });
    };

    const handleEditSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFile) return;

        try {
            let metadataJson = null;
            if (editData.metadata) {
                try {
                    metadataJson = JSON.parse(editData.metadata);
                } catch (e) {
                    addToast({ type: 'error', message: 'Metadados JSON inválidos' });
                    return;
                }
            }

            await driveApi.update(selectedFile.id, {
                name: editData.name,
                description: editData.description,
                access_type: editData.access_type,
                metadata: metadataJson
            });

            addToast({ type: 'success', message: t('common:save') });
            setIsEditModalOpen(false);
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: extractErrorMessage(error, t) });
        }
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const result = await driveApi.findAll({
                page,
                limit,
                q: search
            });
            setData(result.data);
            setTotal(result.meta.total);
        } catch (error) {
            addToast({ type: 'error', message: extractErrorMessage(error, t) });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [page, search]);

    // Handle preview blob loading
    useEffect(() => {
        if (previewFile) {
            const loadPreview = async () => {
                try {
                    const url = previewFile.version
                        ? `/drive/${previewFile.id}/versions/${previewFile.version}/download?inline=true`
                        : `/drive/${previewFile.id}/download?inline=true`;
                    const response = await apiClient.get(url, { responseType: 'blob' });
                    const blob = new Blob([response.data], { type: previewFile.mime });
                    const blobUrl = window.URL.createObjectURL(blob);
                    setPreviewUrl(blobUrl);
                } catch (error) {
                    addToast({ type: 'error', message: 'Erro ao carregar visualização' });
                }
            };
            loadPreview();
        } else {
            if (previewUrl) window.URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
    }, [previewFile]);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadData.file) return;

        const formData = new FormData();
        formData.append('file', uploadData.file);
        if (!selectedFile) {
            formData.append('name', uploadData.name);
            formData.append('access_type', uploadData.access_type);
        }
        formData.append('description', uploadData.description);
        formData.append('origin_module', 'drive');

        try {
            if (selectedFile) {
                await driveApi.uploadVersion(selectedFile.id, formData);
                addToast({ type: 'success', message: t('common:save') });
            } else {
                await driveApi.upload(formData);
                addToast({ type: 'success', message: t('common:save') });
            }
            setIsUploadModalOpen(false);
            setUploadData({ name: '', description: '', access_type: 'restricted', file: null });
            setSelectedFile(null);
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: extractErrorMessage(error, t) });
        }
    };

    const handleDownload = async (file: DriveFile, version?: number) => {
        try {
            await driveApi.download(file.id, file.name, version);
        } catch (error) {
            addToast({ type: 'error', message: extractErrorMessage(error, t) });
        }
    };

    const handleDelete = async () => {
        if (!deleteConfirm) return;
        try {
            await driveApi.delete(deleteConfirm);
            addToast({ type: 'success', message: t('common:delete') });
            setDeleteConfirm(null);
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: extractErrorMessage(error, t) });
        }
    };

    const columns: ColumnDef<DriveFile>[] = [
        {
            header: t('drive:table.name'),
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <FileText size={20} />
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900">{f.name}</span>
                            {f.is_purged && <Badge variant="neutral" className="text-[10px] px-1.5 py-0 uppercase">Purged</Badge>}
                        </div>
                        <span className="text-xs text-gray-500 line-clamp-1">{f.description || '-'}</span>
                    </div>
                </div>
            )
        },
        {
            header: t('drive:table.access'),
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-1.5">
                    {f.access_type === 'public' ? (
                        <Badge variant="success">
                            {t('drive:accessTypes.public')}
                        </Badge>
                    ) : (
                        <Badge variant="warning">
                            {t('drive:accessTypes.restricted')}
                        </Badge>
                    )}
                </div>
            )
        },
        {
            header: t('drive:table.origin_module'),
            cell: (f: DriveFile) => (
                <span className="text-gray-600 text-sm">
                    {f.origin_module || 'system'}
                </span>
            )
        },
        {
            header: t('drive:table.version'),
            cell: (f: DriveFile) => <Badge variant="neutral">v{f.lastVersion?.version_number || f.current_version}</Badge>
        },
        {
            header: t('drive:table.updated_at'),
            cell: (f: DriveFile) => (
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Calendar size={12} />
                    {formatDate(f.lastVersion?.created_at || f.updated_at, true)}
                </div>
            )
        },
        {
            header: t('drive:table.actions'),
            className: 'text-right',
            stickyRight: true,
            cell: (f: DriveFile) => (
                <div className="flex justify-end gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setSelectedFile(f);
                            setEditData({
                                name: f.name,
                                description: f.description || '',
                                access_type: f.access_type,
                                metadata: f.metadata ? JSON.stringify(f.metadata, null, 2) : ''
                            });
                            setIsEditModalOpen(true);
                        }}
                        title={t('common:edit')}
                    >
                        <Edit2 size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleCopyLink(f)}
                        title="Copiar Link"
                    >
                        <Copy size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setSelectedFile(f);
                            setIsUploadModalOpen(true);
                        }}
                        title={t('drive:actions.newVersion')}
                    >
                        <PlusCircle size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={f.is_purged}
                        onClick={() => setPreviewFile({
                            id: f.id,
                            version: f.lastVersion?.version_number,
                            mime: f.lastVersion?.mime_type || '',
                            name: f.name
                        })}
                        title={f.is_purged ? 'Arquivo purgado (conteúdo físico removido)' : t('drive:actions.view')}
                    >
                        <Eye size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setSelectedFile(f);
                            setIsHistoryOpen(true);
                        }}
                        title={t('drive:actions.history')}
                    >
                        <History size={16} />
                    </Button>
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={f.is_purged}
                        onClick={() => handleDownload(f, f.lastVersion?.version_number)}
                        title={f.is_purged ? 'Arquivo purgado (conteúdo removido)' : t('drive:actions.download')}
                    >
                        <Download size={16} />
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteConfirm(f.id)}
                        title={t('drive:actions.delete')}
                    >
                        <Trash2 size={16} />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="flex flex-col gap-6 animate-in fade-in duration-500">
            <PageHeader
                title={t('drive:title')}
                subtitle={t('drive:menu.list')}
                action={
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => navigate('/drive/cleanup')}>
                            <div className="flex items-center gap-2">
                                <Wind size={20} />
                                Limpeza
                            </div>
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => {
                                setSelectedFile(null);
                                setIsUploadModalOpen(true);
                            }}
                        >
                            <div className="flex items-center gap-2">
                                <PlusCircle size={20} />
                                {t('drive:actions.newFile')}
                            </div>
                        </Button>
                    </div>
                }
            />

            <div className="flex flex-col gap-4 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <Input
                            className="pl-10"
                            placeholder={t('common:search')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <DataTable
                    data={data}
                    columns={columns}
                    keyExtractor={(f: DriveFile) => f.id}
                    loading={loading}
                    pagination={{
                        page,
                        total,
                        limit,
                        onNext: () => setPage(p => p + 1),
                        onPrev: () => setPage(p => Math.max(1, p - 1))
                    }}
                />
            </div >

            {/* Modal de Upload / Nova Versão */}
            < Modal
                isOpen={isUploadModalOpen}
                onClose={() => {
                    setIsUploadModalOpen(false);
                    setSelectedFile(null);
                }}
                title={selectedFile ? t('drive:modals.newVersionTitle') : t('drive:modals.uploadTitle')}
            >
                <form onSubmit={handleUpload} className="flex flex-col gap-4">
                    {!selectedFile && (
                        <Input
                            label={t('drive:table.name')}
                            required
                            value={uploadData.name}
                            onChange={(e) => setUploadData({ ...uploadData, name: e.target.value })}
                        />
                    )}
                    <Input
                        label={t('drive:modals.description')}
                        value={uploadData.description}
                        onChange={(e) => setUploadData({ ...uploadData, description: e.target.value })}
                    />
                    {!selectedFile && (
                        <Select
                            label={t('drive:modals.accessType')}
                            value={uploadData.access_type}
                            onChange={(e) => setUploadData({ ...uploadData, access_type: e.target.value })}
                            options={[
                                { value: 'public', label: t('drive:accessTypes.public') },
                                { value: 'restricted', label: t('drive:accessTypes.restricted') }
                            ]}
                        />
                    )}
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">{t('drive:modals.file')}</label>
                        <input
                            type="file"
                            required
                            onChange={(e) => setUploadData({ ...uploadData, file: e.target.files?.[0] || null })}
                            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                    </div>
                    <div className="flex justify-end gap-3 mt-4">
                        <Button variant="secondary" onClick={() => setIsUploadModalOpen(false)}>
                            {t('drive:modals.cancel')}
                        </Button>
                        <Button variant="primary" type="submit">
                            {t('drive:modals.save')}
                        </Button>
                    </div>
                </form>
            </Modal >

            {/* Modal de Edição de Metadados */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title={`Editar Arquivo: ${selectedFile?.name}`}
            >
                <form onSubmit={handleEditSave} className="flex flex-col gap-4">
                    <Input
                        label={t('drive:table.name')}
                        required
                        value={editData.name}
                        onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    />
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">{t('drive:modals.description')}</label>
                        <textarea
                            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 min-h-[80px]"
                            value={editData.description}
                            onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                        />
                    </div>
                    <Select
                        label={t('drive:modals.accessType')}
                        value={editData.access_type}
                        onChange={(e) => setEditData({ ...editData, access_type: e.target.value as any })}
                        options={[
                            { value: 'public', label: t('drive:accessTypes.public') },
                            { value: 'restricted', label: t('drive:accessTypes.restricted') }
                        ]}
                    />
                    <div className="flex flex-col gap-1">
                        <label className="text-sm font-medium text-gray-700">Metadados (JSON)</label>
                        <textarea
                            className="w-full p-2 border border-gray-300 rounded-md font-mono text-sm min-h-[120px]"
                            value={editData.metadata}
                            onChange={(e) => setEditData({ ...editData, metadata: e.target.value })}
                            placeholder='{"chave": "valor"}'
                        />
                        <span className="text-xs text-gray-500">Opcional. Deve ser um JSON válido.</span>
                    </div>
                    <div className="flex justify-end gap-3 mt-4">
                        <Button variant="secondary" onClick={() => setIsEditModalOpen(false)}>
                            {t('drive:modals.cancel')}
                        </Button>
                        <Button variant="primary" type="submit">
                            {t('common:save')}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Modal de Histórico */}
            {
                selectedFile && (
                    <VersionHistoryModal
                        isOpen={isHistoryOpen}
                        onClose={() => setIsHistoryOpen(false)}
                        fileId={selectedFile.id}
                        fileName={selectedFile.name}
                        isPurged={selectedFile.is_purged}
                        onPreview={(v: DriveFileVersion) => setPreviewFile({ id: selectedFile.id, version: v.version_number, mime: v.mime_type, name: selectedFile.name })}
                        onDownload={(v: DriveFileVersion) => handleDownload(selectedFile, v.version_number)}
                    />
                )
            }

            {/* Modal de Preview (Simples) */}
            <Modal
                isOpen={!!previewFile}
                onClose={() => setPreviewFile(null)}
                title={`${t('drive:modals.previewTitle')} - ${previewFile?.name}`}
                size="lg"
            >
                {previewFile && (
                    <div className="flex items-center justify-center p-4 bg-gray-50 rounded-lg min-h-[400px]">
                        {!previewUrl ? (
                            <div className="flex items-center gap-2 text-gray-400">
                                <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                {t('common:loading')}...
                            </div>
                        ) : previewFile.mime.startsWith('image/') ? (
                            <img
                                src={previewUrl}
                                alt={previewFile.name}
                                className="max-w-full max-h-[70vh] rounded shadow-md"
                            />
                        ) : previewFile.mime === 'application/pdf' ? (
                            <iframe
                                src={previewUrl}
                                className="w-full h-[70vh]"
                                title="PDF Preview"
                            />
                        ) : (
                            <div className="flex flex-col items-center gap-4 text-gray-500">
                                <ShieldAlert size={48} className="text-yellow-500" />
                                <p>{t('drive:modals.previewUnavailable')}</p>
                                <Button
                                    onClick={() => handleDownload({ id: previewFile.id, name: previewFile.name } as any, previewFile.version)}
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
                                >
                                    <Download size={20} />
                                    {t('drive:actions.download')}
                                </Button>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            {/* Modal de Confirmação de Exclusão */}
            <Modal
                isOpen={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('drive:actions.delete')}
            >
                <div className="flex flex-col gap-4">
                    <p className="text-gray-600">{t('common:delete')}?</p>
                    <div className="flex justify-end gap-3">
                        <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
                            {t('drive:modals.cancel')}
                        </Button>
                        <Button variant="danger" onClick={handleDelete}>
                            {t('drive:actions.delete')}
                        </Button>
                    </div>
                </div>
            </Modal>
        </div >
    );
};
