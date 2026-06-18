import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { portalApi } from '../api/portalApi';
import { DataTable, Button, PageHeader, Badge, useToast, Modal, Input, Select, FileAttachment } from '../../../core/ui';
import { Plus, Edit, Trash2, Globe, Copy, Clock, Upload } from 'lucide-react';

interface PortalPage {
    id: string;
    slug: string;
    title: string;
    status: string;
    updated_at: string;
}

export const PageList: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { success } = useToast();
    const [pages, setPages] = useState<PortalPage[]>([]);
    const [loading, setLoading] = useState(true);

    // Upload HTML Modal State
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [uploadTitle, setUploadTitle] = useState('');
    const [uploadSlug, setUploadSlug] = useState('');
    const [uploadStatus, setUploadStatus] = useState('PUBLISHED');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploadLoading, setUploadLoading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    // Duplicate Modal State
    const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
    const [pageToDuplicate, setPageToDuplicate] = useState<{ id: string, slug: string } | null>(null);
    const [newSlug, setNewSlug] = useState('');

    const fetchPages = async () => {
        try {
            setLoading(true);
            const { data } = await portalApi.getPages();
            setPages(data.data);
        } catch (error) {
            console.error('Failed to fetch pages', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPages();
    }, []);

    const handleDelete = async (id: string) => {
        if (window.confirm(t('common:confirmations.delete'))) {
            try {
                await portalApi.deletePage(id);
                fetchPages();
            } catch (error) {
                console.error('Failed to delete page', error);
            }
        }
    };

    const openDuplicateModal = (page: PortalPage) => {
        setPageToDuplicate({ id: page.id, slug: page.slug });
        setNewSlug(`${page.slug}-copy`);
        setIsDuplicateModalOpen(true);
    };

    const handleConfirmDuplicate = async () => {
        if (!pageToDuplicate || !newSlug) return;

        try {
            await portalApi.duplicatePage(pageToDuplicate.id, newSlug);
            success(t('common:notifications.success'));
            setIsDuplicateModalOpen(false);
            setPageToDuplicate(null);
            setNewSlug('');
            fetchPages();
        } catch (error) {
            console.error('Failed to duplicate page', error);
            // Assuming error toast is available or fallback to console/alert for now specific to this context
            // If useToast has error method, we should use it. For now keeping it simple but ensuring flow is correct.
        }
    };

    const handleFileChange = (file: File | null) => {
        setUploadFile(file);
        if (file) {
            // Strip extension
            const baseName = file.name.replace(/\.[^/.]+$/, "");
            // Convert to slug format (lowercase, replace spaces/special chars with hyphens)
            const sanitizedSlug = baseName
                .toLowerCase()
                .normalize('NFD') // remove accents
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)+/g, '');
            const finalSlug = `static-${sanitizedSlug}`;

            if (!uploadSlug) {
                setUploadSlug(finalSlug);
            }
            if (!uploadTitle) {
                // Capitalize words for title
                const derivedTitle = baseName
                    .split(/[-_\s]+/)
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ');
                setUploadTitle(derivedTitle);
            }
        }
    };

    const handleConfirmUpload = async () => {
        if (!uploadFile) {
            setUploadError('Por favor, selecione um arquivo HTML.');
            return;
        }
        if (!uploadTitle.trim()) {
            setUploadError('Por favor, insira um título.');
            return;
        }
        if (!uploadSlug.trim()) {
            setUploadError('Por favor, insira um slug.');
            return;
        }
        
        let finalSlug = uploadSlug.trim();
        if (!finalSlug.startsWith('static-')) {
            finalSlug = `static-${finalSlug}`;
        }

        try {
            setUploadLoading(true);
            setUploadError(null);

            // 1. Ler o conteúdo do arquivo
            const fileContent = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target?.result as string);
                reader.onerror = () => reject(new Error('Erro ao ler o arquivo.'));
                reader.readAsText(uploadFile);
            });

            // 2. Criar a página
            const createRes = await portalApi.createPage({
                title: uploadTitle.trim(),
                slug: finalSlug,
                is_public: true
            });
            const newPageId = createRes.data.id;

            // 3. Montar sessões com o HTML
            const sessionsToSave = [
                {
                    session_type: 'html',
                    anchor_id: 'html_1',
                    fields: [
                        { field_key: 'html_content', field_type: 'HTML', text_value: fileContent },
                        { field_key: 'bgColor', field_type: 'COLOR', text_value: 'transparent' },
                        { field_key: 'padding', field_type: 'TEXT', text_value: '0' }
                    ]
                }
            ];

            // 4. Atualizar a página com a sessão e o status correto
            await portalApi.updatePage(newPageId, {
                title: uploadTitle.trim(),
                slug: finalSlug,
                status: uploadStatus,
                is_public: true,
                sessions: sessionsToSave
            });

            success('Página HTML criada com sucesso!');
            setIsUploadModalOpen(false);
            // Reset state
            setUploadTitle('');
            setUploadSlug('');
            setUploadFile(null);
            setUploadStatus('PUBLISHED');
            // Refresh list
            fetchPages();
        } catch (error: any) {
            console.error('Failed to upload HTML page', error);
            const msg = error.response?.data?.message || error.message || 'Erro desconhecido.';
            setUploadError(msg === 'portal:errors.slugAlreadyExists' ? 'Este slug já está em uso.' : msg);
        } finally {
            setUploadLoading(false);
        }
    };

    const columns = [
        { header: t('portal:list.title'), accessorKey: 'title' as keyof PortalPage },
        { header: t('portal:list.slug'), accessorKey: 'slug' as keyof PortalPage },
        {
            header: t('portal:list.status'),
            cell: (row: PortalPage) => (
                <Badge variant={row.status === 'PUBLISHED' ? 'success' : 'warning'}>
                    {t(`portal:status.${row.status.toLowerCase()}`)}
                </Badge>
            )
        },
        {
            header: t('portal:list.updatedAt'),
            cell: (row: PortalPage) => new Date(row.updated_at).toLocaleDateString()
        },
        {
            header: t('common:actions'),
            stickyRight: true,
            cell: (row: PortalPage) => (
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDuplicateModal(row)}
                        title={t('common:duplicate')}
                    >
                        <Copy className="w-4 h-4 text-gray-500" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/portal/pages/${row.id}/history`)}
                        title={t('portal:actions.versionHistory')}
                    >
                        <Clock className="w-4 h-4 text-blue-500" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/portal/editor/${row.id}`)}
                        title={t('common:edit')}
                    >
                        <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(row.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        title={t('common:delete')}
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                    <a
                        href={`/p/${row.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 hover:bg-gray-100 rounded-md text-blue-600"
                        title={t('portal:actions.viewLive')}
                    >
                        <Globe className="w-4 h-4" />
                    </a>
                </div>
            )
        }
    ];

    return (
        <div className="p-6">
            <PageHeader
                title={t('portal:title')}
                subtitle={t('portal:description')}
                action={
                    <div className="flex gap-2">
                        <Button onClick={() => setIsUploadModalOpen(true)} variant="outline">
                            <Upload className="w-4 h-4 mr-2" />
                            Subir HTML
                        </Button>
                        <Button onClick={() => navigate('/portal/new')}>
                            <Plus className="w-4 h-4 mr-2" />
                            {t('portal:actions.newPage')}
                        </Button>
                    </div>
                }
            />

            <DataTable
                columns={columns}
                data={pages}
                loading={loading}
                keyExtractor={(item) => item.id}
            />

            <Modal
                isOpen={isDuplicateModalOpen}
                onClose={() => setIsDuplicateModalOpen(false)}
                title={t('portal:actions.duplicatePage')}
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsDuplicateModalOpen(false)}>
                            {t('common:cancel')}
                        </Button>
                        <Button onClick={handleConfirmDuplicate}>
                            {t('common:confirm')}
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                        {t('portal:prompts.enterNewSlugDescription', 'Digite o novo slug (URL) para a cópia da página:')}
                    </p>
                    <Input
                        label={t('portal:fields.slug')}
                        value={newSlug}
                        onChange={(e) => setNewSlug(e.target.value)}
                        placeholder="ex: minha-pagina-copy"
                        autoFocus
                    />
                </div>
            </Modal>

            <Modal
                isOpen={isUploadModalOpen}
                onClose={() => !uploadLoading && setIsUploadModalOpen(false)}
                title="Subir HTML"
                footer={
                    <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={() => setIsUploadModalOpen(false)} disabled={uploadLoading}>
                            {t('common:cancel')}
                        </Button>
                        <Button onClick={handleConfirmUpload} loading={uploadLoading}>
                            Confirmar
                        </Button>
                    </div>
                }
            >
                <div className="space-y-4">
                    {uploadError && (
                        <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg font-medium">
                            {uploadError}
                        </div>
                    )}
                    <FileAttachment
                        label="Arquivo HTML"
                        accept=".html"
                        onChange={handleFileChange}
                        hint="Arraste ou clique para selecionar o arquivo HTML (.html)"
                        disabled={uploadLoading}
                    />
                    <Input
                        label="Título da Página"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="Ex: Minha Campanha de Vendas"
                        disabled={uploadLoading}
                    />
                    <div>
                        <Input
                            label="URL (Slug)"
                            value={uploadSlug.replace(/^static-/, '')}
                            onChange={(e) => {
                                const val = e.target.value.toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
                                setUploadSlug(val ? `static-${val}` : '');
                            }}
                            placeholder="Ex: minha-campanha"
                            disabled={uploadLoading}
                        />
                        {uploadSlug && (
                            <p className="mt-1 text-xs text-gray-500 font-mono">
                                URL final: /p/{uploadSlug}
                            </p>
                        )}
                    </div>
                    <Select
                        label="Status Inicial"
                        value={uploadStatus}
                        onChange={(e) => setUploadStatus(e.target.value)}
                        options={[
                            { value: 'PUBLISHED', label: 'Publicado' },
                            { value: 'DRAFT', label: 'Rascunho' }
                        ]}
                        disabled={uploadLoading}
                    />
                </div>
            </Modal>
        </div>
    );
};
