import React, { useState, useEffect, useRef } from 'react';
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
import { RichTextToolbar } from '../components/RichTextToolbar';

export const BlogPostForm: React.FC = () => {
    const { t } = useTranslation('blog');
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { addToast } = useToast();
    const isEdit = !!id;

    const [loading, setLoading] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const [previewMode, setPreviewMode] = useState<'markdown' | 'html'>('markdown');
    const [showToolbar, setShowToolbar] = useState(true);
    const [formData, setFormData] = useState<Partial<BlogPost>>({
        title: '',
        slug: '',
        content: '',
        summary: '',
        coverImage: '',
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
                publishedAt: res.data.publishedAt ? new Date(res.data.publishedAt).toISOString() : new Date().toISOString(),
                displayDate: res.data.displayDate ? new Date(res.data.displayDate).toISOString() : undefined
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

    const handleInsert = (prefix: string, suffix: string = '') => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        const before = text.substring(0, start);
        const selection = text.substring(start, end);
        const after = text.substring(end);

        const newContent = `${before}${prefix}${selection}${suffix}${after}`;
        setFormData(prev => ({ ...prev, content: newContent }));
        
        // Colocar o cursor novamente no lugar certo após o render
        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + prefix.length, end + prefix.length);
        }, 0);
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
                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <Input
                                label={t('fields.slug', 'URL (Slug)')}
                                value={formData.slug}
                                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="flex flex-col mb-1 pb-1">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">{t('fields.isActive', 'Ativo')}</label>
                            <Toggle
                                checked={formData.isActive || false}
                                onChange={(checked) => setFormData(prev => ({ ...prev, isActive: checked }))}
                            />
                        </div>
                    </div>
                    <div className="flex gap-4 items-end">
                        <div className="flex-1">
                            <Input
                                label={t('fields.coverImage', 'Foto de Capa (URL)')}
                                value={formData.coverImage}
                                onChange={(e) => setFormData(prev => ({ ...prev, coverImage: e.target.value }))}
                                placeholder="https://exemplo.com/imagem.jpg"
                            />
                        </div>
                        {formData.coverImage && (
                            <div className="w-16 h-10 border rounded overflow-hidden mb-1 flex items-center justify-center bg-gray-50">
                                <img src={formData.coverImage} className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} />
                            </div>
                        )}
                    </div>
                    <TextArea
                        label={t('fields.summary', 'Resumo')}
                        value={formData.summary || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                        rows={2}
                    />
                    <Input
                        label={t('fields.menuItem', 'Item de Menu / Categoria')}
                        value={formData.menuItem || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, menuItem: e.target.value }))}
                        placeholder="Ex: Tecnologia, Negócios, Tutoriais..."
                    />
                    <div className="grid grid-cols-2 gap-6">
                        <div className="flex flex-col">
                            <DatePicker
                                label={t('fields.publishedAt', 'Data de Publicação')}
                                value={formData.publishedAt ? formData.publishedAt.split('T')[0] : ''}
                                onChange={(date) => setFormData(prev => ({ ...prev, publishedAt: date }))}
                            />
                            <p className="text-[10px] text-gray-400 mt-1.5 italic">
                                <strong>{t('help.publishedAt_label', 'Agendamento:')}</strong> {t('help.publishedAt', 'Define quando o post aparecerá no blog.')}
                            </p>
                        </div>
                        <div className="flex flex-col">
                            <DatePicker
                                label={t('fields.displayDate', 'Data de Exibição')}
                                value={formData.displayDate ? formData.displayDate.split('T')[0] : ''}
                                onChange={(date) => setFormData(prev => ({ ...prev, displayDate: date }))}
                            />
                            <p className="text-[10px] text-gray-400 mt-1.5 italic">
                                <strong>{t('help.displayDate_label', 'Editorial:')}</strong> {t('help.displayDate', 'Data que aparecerá para os leitores.')}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col flex-1 min-h-[350px]">
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-sm font-medium text-gray-700">{t('fields.content', 'Conteúdo')}</label>
                            <button 
                                type="button"
                                onClick={() => setShowToolbar(!showToolbar)}
                                className={`text-xs px-2 py-0.5 rounded ${showToolbar ? 'bg-primary-50 text-primary-600' : 'bg-gray-100 text-gray-400'}`}
                            >
                                {showToolbar ? 'Ocultar Ferramentas' : 'Ver Ferramentas'}
                            </button>
                        </div>
                        <div className="flex flex-col flex-1 border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-primary-500">
                            {showToolbar && (
                                <RichTextToolbar 
                                    onInsert={(prefix, suffix) => {
                                        if (previewMode === 'html') {
                                            if (prefix === '**') handleInsert('<b>', '</b>');
                                            else if (prefix === '# ') handleInsert('<h1>', '</h1>');
                                            else if (prefix === '## ') handleInsert('<h2>', '</h2>');
                                            else if (prefix === '### ') handleInsert('<h3>', '</h3>');
                                            else if (prefix === '- ') handleInsert('<li>', '</li>');
                                            else handleInsert(prefix, suffix);
                                        } else {
                                            handleInsert(prefix, suffix);
                                        }
                                    }} 
                                />
                            )}
                            <textarea
                                ref={textareaRef}
                                value={formData.content}
                                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                                className="flex-1 w-full p-4 focus:outline-none resize-none font-mono text-sm min-h-[250px]"
                                placeholder={t('placeholders.content', 'Escreva seu post aqui...')}
                            />
                        </div>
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
                            {formData.coverImage && (
                                <div className="mb-8 rounded-3xl overflow-hidden shadow-lg aspect-video">
                                    <img src={formData.coverImage} className="w-full h-full object-cover" />
                                </div>
                            )}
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
