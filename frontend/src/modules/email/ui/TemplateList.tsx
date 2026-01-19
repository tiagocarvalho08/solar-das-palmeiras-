import { useNavigate } from "react-router-dom";
import { DataTable } from "../../../core/ui/DataTable";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { emailApi, type EmailTemplate } from "../api/emailApi";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { Badge } from "../../../core/ui/Badge";

export function TemplateList() {
    const { t } = useTranslation('email');
    const navigate = useNavigate();
    const [templates, setTemplates] = useState<EmailTemplate[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const data = await emailApi.getTemplates();
            setTemplates(data);
        } catch (error) {
            toast.error(t('errors.loadFailed', { defaultValue: 'Failed to load templates' }));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleDelete = async (id: string) => {
        if (!confirm(t('confirmDelete', { defaultValue: 'Are you sure?' }))) return;
        try {
            await emailApi.deleteTemplate(id);
            toast.success(t('success.deleted', { defaultValue: 'Template deleted' }));
            loadData();
        } catch (error) {
            toast.error(t('errors.deleteFailed', { defaultValue: 'Failed to delete template' }));
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('templates.title', { defaultValue: 'Email Templates' })}
                subtitle={t('templates.subtitle', { defaultValue: 'Manage your email templates' })}
                action={<Button onClick={() => navigate('new')}>{t('actions.new', { defaultValue: 'New Template' })}</Button>}
            />

            <DataTable
                data={templates}
                loading={loading}
                keyExtractor={(item) => item.id}
                columns={[
                    { header: t('cols.name', { defaultValue: 'Name' }), accessorKey: 'name' },
                    { header: t('cols.subject', { defaultValue: 'Subject' }), accessorKey: 'subject' },
                    { header: t('cols.language', { defaultValue: 'Language' }), accessorKey: 'language' },
                    {
                        header: t('cols.status', { defaultValue: 'Status' }),
                        accessorKey: 'active',
                        cell: (item) => <Badge variant={item.active ? 'success' : 'neutral'}>{item.active ? 'Active' : 'Inactive'}</Badge>
                    },
                    {
                        header: '',
                        accessorKey: 'id',
                        cell: (item) => (
                            <div className="flex gap-2 justify-end">
                                <Button variant="ghost" size="sm" onClick={() => navigate(`${item.id}`)}>Edit</Button>
                                <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDelete(item.id)}>Delete</Button>
                            </div>
                        )
                    }
                ]}
            />
        </div>
    );
}
