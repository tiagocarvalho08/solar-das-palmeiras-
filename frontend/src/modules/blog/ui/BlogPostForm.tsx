import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { TextArea } from '../../../core/ui/TextArea';
import { Toggle } from '../../../core/ui/Toggle';
import { DatePicker } from '../../../core/ui/DatePicker';
import { MarkdownViewer } from '../../../core/ui/MarkdownViewer';
import { RenderHtml } from '../../../core/ui/RenderHtml';
import { useToast } from '../../../core/ui/toast';
import { blogApi } from '../api/blogApi';
import type { BlogPost } from '../api/blogApi';
import { extractErrorMessage } from '../../../core/utils/error';

export const BlogPostForm: React.FC = () => {
    const { t } = useTranslation('blog');
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { addToast } = useToast();
    const isEdit = !!id;

    const [loading, setLoading] = useState(false);
    const [previewMode, setPreviewMode] = useState<'markdown' | 'html'>('markdown');
    const [formData, setFormData] = useState<Partial<BlogPost>>({
        title: '',
        slug: '',
        content: '',
        summary: '',
        isActive: true,
        publishedAt: new Date().toISOString()
    });

    useEffect(() => {
        if (isEdit && id) {
            loadPost(id);
        }
    }, [id]);

    const loadPost = async (postId: string) => {
        setLoading(true);
        try {
            const res = await blogApi.getAdminPost(postId);
            setFormData({
                ...res.data,
                publishedAt: res.data.publishedAt ? new Date(res.data.publishedAt).toISOString() : new Date().toISOString()
            });
        } catch (err) {
            addToast({ type: 'error', message: t('errors.loadPost', 'Erro ao carregar postagem') });
            navigate('/admin/blog');
        } finally {
            setLoading(false);
        }
    };

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const title = e.target.value;
        const slug = title.toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^\w\s-]/g, "")
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-")
            .trim();
        
        setFormData(prev => ({ ...prev, title, slug: isEdit ? prev.slug : slug }));
    };

    const handleSubmit = async () => {
        if (!formData.title || !formData.slug || !formData.content) {
            addToast({ type: 'error', message: t('errors.fillRequired', 'Preencha os campos obrigatórios') });
            return;
        }

        setLoading(true);
        try {
            if (isEdit && id) {
                await blogApi.updatePost(id, formData);
                addToast({ type: 'success', message: t('messages.updateSuccess', 'Postagem atualizada') });
            } else {
                await blogApi.createPost(formData);
                addToast({ type: 'success', message: t('messages.createSuccess', 'Postagem criada') });
            }
            navigate('/admin/blog');
        } catch (err: any) {
            addToast({ type: 'error', message: extractErrorMessage(err, t) });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={isEdit ? t('edit.title', 'Editar Postagem') : t('new.title', 'Nova Postagem')}
                action={
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => navigate('/admin/blog')} disabled={loading}>
                            {t('actions.cancel', 'Cancelar')}
                        </Button>
                        <Button onClick={handleSubmit} loading={loading}>
                            {t('actions.save', 'Salvar')}
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-250px)]">
                <div className="space-y-4 bg-white p-6 rounded-lg border border-gray-200 shadow-sm overflow-y-auto">
                    <Input
                        label={t('fields.title', 'Título')}
                        value={formData.title}
                        onChange={handleTitleChange}
                        required
                    />
                    <Input
                        label={t('fields.slug', 'URL (Slug)')}
                        value={formData.slug}
                        onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                        required
                    />
                    <TextArea
                        label={t('fields.summary', 'Resumo')}
                        value={formData.summary}
                        onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                        rows={2}
                    />
                    <div className="flex gap-6">
                        <div className="flex-1">
                            <DatePicker
                                label={t('fields.publishedAt', 'Data de Publicação')}
                                value={formData.publishedAt ? formData.publishedAt.split('T')[0] : ''}
                                onChange={(date) => setFormData(prev => ({ ...prev, publishedAt: date }))}
                            />
                        </div>
                        <div className="flex flex-col justify-center">
                            <label className="text-sm font-medium text-gray-700 mb-1">{t('fields.isActive', 'Ativo')}</label>
                            <Toggle
                                checked={formData.isActive || false}
                                onChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                            />
                        </div>
                    </div>
                    <div className="flex flex-col flex-1 min-h-[300px]">
                        <label className="text-sm font-medium text-gray-700 mb-1">{t('fields.content', 'Conteúdo')}</label>
                        <textarea
                            value={formData.content}
                            onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                            className="flex-1 w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none resize-none font-mono text-sm min-h-[250px]"
                            placeholder={t('placeholders.content', 'Escreva seu post aqui...')}
                        />
                    </div>
                </div>

                <div className="flex flex-col bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                    <div className="bg-white border-b border-gray-200 px-4 py-2 flex justify-between items-center">
                        <span className="text-sm font-semibold text-gray-500 uppercase tracking-wider">{t('preview', 'Pré visualização')}</span>
                        <div className="flex bg-gray-100 p-1 rounded-md">
                            <button
                                onClick={() => setPreviewMode('markdown')}
                                className={`px-3 py-1 text-xs rounded-md transition-all ${previewMode === 'markdown' ? 'bg-white shadow-sm font-bold text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                Markdown
                            </button>
                            <button
                                onClick={() => setPreviewMode('html')}
                                className={`px-3 py-1 text-xs rounded-md transition-all ${previewMode === 'html' ? 'bg-white shadow-sm font-bold text-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                HTML
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 p-8 overflow-auto bg-white">
                        <div className="max-w-none">
                            <h1 className="text-4xl font-extrabold mb-4 text-gray-900 leading-tight">{formData.title || t('preview.title', 'Título do Post')}</h1>
                            {formData.summary && (
                                <p className="text-xl text-gray-500 italic mb-8 border-l-4 border-primary-500 pl-6 py-2 bg-gray-50 rounded-r-lg">{formData.summary}</p>
                            )}
                            <div className="divider h-px bg-gray-100 mb-8" />
                            {previewMode === 'markdown' ? (
                                <MarkdownViewer content={formData.content || ''} />
                            ) : (
                                <RenderHtml html={formData.content || ''} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
