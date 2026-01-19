import { useNavigate } from "react-router-dom";
import { DataTable } from "../../../core/ui/DataTable";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { emailApi, type EmailHeader, type EmailFooter } from "../api/emailApi";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Tabs } from "../../../core/ui/Tabs";
import { Badge } from "../../../core/ui/Badge";
import { toast } from "react-toastify";

export function HeaderFooterList() {
    const { t } = useTranslation('email');
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('headers');
    const [headers, setHeaders] = useState<EmailHeader[]>([]);
    const [footers, setFooters] = useState<EmailFooter[]>([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const [h, f] = await Promise.all([emailApi.getHeaders(), emailApi.getFooters()]);
            setHeaders(h);
            setFooters(f);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleDeleteHeader = async (id: string) => {
        if (!confirm('Are you sure?')) return;
        try {
            await emailApi.deleteHeader(id);
            toast.success('Header deleted');
            loadData();
        } catch (e) { toast.error('Failed to delete header'); }
    }

    const handleDeleteFooter = async (id: string) => {
        if (!confirm('Are you sure?')) return;
        try {
            await emailApi.deleteFooter(id);
            toast.success('Footer deleted');
            loadData();
        } catch (e) { toast.error('Failed to delete footer'); }
    }

    const columns: any[] = [
        { header: 'Name', accessorKey: 'name' },
        {
            header: 'Status',
            accessorKey: 'active',
            cell: (item: any) => <Badge variant={item.active ? 'success' : 'neutral'}>{item.active ? 'Active' : 'Inactive'}</Badge>
        },
    ];

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('styles.title', { defaultValue: 'Headers & Footers' })}
                subtitle={t('styles.subtitle', { defaultValue: 'Manage email styles' })}
            />

            <Tabs
                activeTab={activeTab}
                onChange={setActiveTab}
                tabs={[
                    { id: 'headers', label: 'Headers' },
                    { id: 'footers', label: 'Footers' }
                ]}
            />

            {activeTab === 'headers' && (
                <div className="space-y-4 pt-4">
                    <div className="flex justify-end">
                        <Button onClick={() => navigate('/email/headers/new')}>New Header</Button>
                    </div>
                    <DataTable
                        data={headers}
                        loading={loading}
                        keyExtractor={(item) => item.id}
                        columns={[
                            ...columns,
                            {
                                header: '',
                                accessorKey: 'id',
                                cell: (item) => (
                                    <div className="flex gap-2 justify-end">
                                        <Button variant="ghost" size="sm" onClick={() => navigate(`/email/headers/${item.id}`)}>Edit</Button>
                                        <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDeleteHeader(item.id)}>Delete</Button>
                                    </div>
                                )
                            }
                        ]}
                    />
                </div>
            )}

            {activeTab === 'footers' && (
                <div className="space-y-4 pt-4">
                    <div className="flex justify-end">
                        <Button onClick={() => navigate('/email/footers/new')}>New Footer</Button>
                    </div>
                    <DataTable
                        data={footers}
                        loading={loading}
                        keyExtractor={(item) => item.id}
                        columns={[
                            ...columns,
                            {
                                header: '',
                                accessorKey: 'id',
                                cell: (item) => (
                                    <div className="flex gap-2 justify-end">
                                        <Button variant="ghost" size="sm" onClick={() => navigate(`/email/footers/${item.id}`)}>Edit</Button>
                                        <Button variant="ghost" size="sm" className="text-red-500" onClick={() => handleDeleteFooter(item.id)}>Delete</Button>
                                    </div>
                                )
                            }
                        ]}
                    />
                </div>
            )}
        </div>
    );
}
