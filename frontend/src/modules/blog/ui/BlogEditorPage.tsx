import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { useToast } from '../../../core/ui/toast';
import { blogApi } from '../api/blogApi';
import type { BlogPost } from '../api/blogApi';
import { Pencil, Trash2, Plus, RotateCcw, Archive, Star, Settings as SettingsIcon } from 'lucide-react';
import { useUI } from '../../../core/contexts/UIContext';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const BlogEditorPage: React.FC = () => {
    const { t } = useTranslation('blog');
    const { confirm } = useUI();
    const navigate = useNavigate();
    const { addToast } = useToast();
    
    const [data, setData] = useState<BlogPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<'active' | 'deleted'>('active');

    const loadData = async () => {
        setLoading(true);
        try {
            const res = view === 'active' 
                ? await blogApi.getAdminPosts() 
                : await blogApi.getDeletedPosts();
            setData(res.data);
        } catch (error) {
            console.error(error);
            addToast({ type: 'error', message: t('errors.loadPosts', 'Erro ao carregar postagens') });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [view]);

    const handleDelete = async (id: string) => {
        const confirmed = await confirm({
            title: t('delete.confirmTitle', 'Excluir Postagem'),
            description: t('delete.confirmDescription', 'Deseja mover esta postagem para a lixeira?'),
            confirmLabel: t('delete.confirmLabel', 'Excluir'),
            variant: 'danger'
        });

        if (!confirmed) return;

        try {
            await blogApi.deletePost(id);
            addToast({ type: 'success', message: t('messages.deletedSuccess', 'Postagem movida para a lixeira') });
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: t('errors.deletePost', 'Erro ao excluir postagem') });
        }
    };

    const handleToggleFeatured = async (id: string) => {
        try {
            await blogApi.toggleFeatured(id);
            addToast({ type: 'success', message: t('messages.featuredUpdated', 'Destaque atualizado') });
            loadData();
        } catch (err) {
            addToast({ type: 'error', message: t('errors.updateFeatured', 'Erro ao atualizar destaque') });
        }
    };

    const handleRestore = async (id: string) => {
        try {
            await blogApi.restorePost(id);
            addToast({ type: 'success', message: t('messages.restoredSuccess', 'Postagem restaurada com sucesso') });
            loadData();
        } catch (error) {
            addToast({ type: 'error', message: t('errors.restorePost', 'Erro ao restaurar postagem') });
        }
    };

    const columns: ColumnDef<BlogPost>[] = [
        {
            header: '',
            accessorKey: 'isFeatured',
            cell: (post) => {
                if (view !== 'active') return null;
                return (
                    <button 
                        onClick={() => handleToggleFeatured(post.id)}
                        className={`p-1 rounded-full transition-colors ${post.isFeatured ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 hover:text-yellow-400'}`}
                        title={t('actions.toggleFeatured', 'Marcar como destaque')}
                    >
                        <Star className="w-5 h-5" />
                    </button>
                );
            }
        },
        { 
            header: t('fields.title', 'Título'), 
            accessorKey: 'title', 
            className: 'font-medium' 
        },
        { 
            header: t('fields.createdAt', 'Criação'), 
            accessorKey: 'createdAt',
            cell: (post) => format(new Date(post.createdAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })
        },
        { 
            header: t('fields.publishedAt', 'Publicação'), 
            accessorKey: 'publishedAt',
            cell: (post) => format(new Date(post.publishedAt), 'dd/MM/yyyy HH:mm', { locale: ptBR })
        },
        { 
            header: t('fields.views', 'Acessos'), 
            accessorKey: 'views',
            className: 'text-center'
        },
        {
            header: t('fields.status', 'Status'),
            accessorKey: 'isActive',
            cell: (post) => (
                <Badge variant={post.isActive ? 'success' : 'warning'}>
                    {post.isActive ? t('status.active', 'Ativo') : t('status.inactive', 'Inativo')}
                </Badge>
            )
        },
        {
            header: '',
            accessorKey: 'id',
            className: 'text-right',
            stickyRight: true,
            cell: (post) => (
                <div className="flex gap-2 justify-end">
                    {view === 'active' ? (
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate(`/admin/blog/edit/${post.id}`)}
                                title={t('actions.edit', 'Editar')}
                            >
                                <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(post.id)}
                                title={t('actions.delete', 'Excluir')}
                                className="text-red-600 hover:bg-red-50"
                            >
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </>
                    ) : (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRestore(post.id)}
                            title={t('actions.restore', 'Restaurar')}
                            className="text-green-600 hover:bg-green-50"
                        >
                            <RotateCcw className="w-4 h-4" />
                        </Button>
                    )}
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={view === 'active' ? t('title', 'Editor de Blog') : t('recycleBin.title', 'Lixeira do Blog')}
                subtitle={view === 'active' ? t('subtitle', 'Gerencie suas postagens públicas') : t('recycleBin.subtitle', 'Restaure postagens excluídas')}
                action={
                    <div className="flex gap-2">
                        {view === 'active' && (
                            <Button 
                                variant="outline"
                                onClick={() => navigate('/admin/blog/settings')}
                                icon={<SettingsIcon className="w-4 h-4" />}
                            >
                                {t('actions.settings', 'Configurações')}
                            </Button>
                        )}
                        <Button 
                            variant="outline"
                            onClick={() => setView(view === 'active' ? 'deleted' : 'active')}
                            icon={view === 'active' ? <Archive className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                        >
                            {view === 'active' ? t('recycleBin.button', 'Lixeira') : t('recycleBin.back', 'Voltar')}
                        </Button>
                        {view === 'active' && (
                            <Button onClick={() => navigate('/admin/blog/new')} icon={<Plus className="w-4 h-4" />}>
                                {t('actions.new', 'Novo Post')}
                            </Button>
                        )}
                    </div>
                }
            />

            <DataTable
                data={data}
                columns={columns}
                loading={loading}
                keyExtractor={(post) => post.id}
            />
        </div>
    );
};
