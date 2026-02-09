import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { portalApi } from '../api/portalApi';
import { DataTable, Button, PageHeader, Badge } from '../../../core/ui';
import { Plus, Edit, Trash2, Globe } from 'lucide-react';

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
    const [pages, setPages] = useState<PortalPage[]>([]);
    const [loading, setLoading] = useState(true);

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
                    <Button onClick={() => navigate('/portal/new')}>
                        <Plus className="w-4 h-4 mr-2" />
                        {t('portal:actions.newPage')}
                    </Button>
                }
            />

            <DataTable
                columns={columns}
                data={pages}
                loading={loading}
                keyExtractor={(item) => item.id}
            />
        </div>
    );
};
