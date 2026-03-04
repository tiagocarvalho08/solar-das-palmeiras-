import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Card } from '../../../core/ui/Card';
import { DataTable } from '../../../core/ui/DataTable';
import { Badge } from '../../../core/ui/Badge';
import { campaignsApi } from '../api/campaignsApi';
import type { Goal } from '../api/campaignsApi';
import { format } from 'date-fns';
import { Mail, AlertCircle, Copy } from 'lucide-react';
import { Button, useToast, Input } from '../../../core/ui';

export const ImportMonitoringPage: React.FC = () => {
    const { id: campaignId } = useParams<{ id: string }>();
    const { t } = useTranslation('campaigns');

    const [loading, setLoading] = useState(true);
    const [participants, setParticipants] = useState<Goal[]>([]);
    const [filterText, setFilterText] = useState('');
    const { success, error } = useToast();

    useEffect(() => {
        if (campaignId) {
            fetchData();
        }
    }, [campaignId]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const results = await campaignsApi.getParticipantsByCampaign(campaignId!);
            setParticipants(results);
        } catch (err) {
            console.error('Failed to load monitoring data', err);
            error(t('campaigns:errors.fetch'));
        } finally {
            setLoading(false);
        }
    };

    const handleResendEmail = async (participantId: string) => {
        try {
            await campaignsApi.resendConfirmationEmail(campaignId!, participantId);
            success(t('goals.success.resendEmail')); // Need to add this translation too or use generic
        } catch (err: any) {
            error(err.response?.data?.message || t('campaigns:errors.resend'));
        }
    };

    const handleCopyLink = (token: string) => {
        const link = `${window.location.origin}/campaign/confirm/${token}`;
        navigator.clipboard.writeText(link).then(() => {
            success(t('monitoring.linkCopied'));
        }).catch(() => {
            error(t('monitoring.linkCopyError'));
        });
    };

    const getStatusVariant = (status: string): any => {
        switch (status) {
            case 'Confirmado': return 'success';
            case 'Email inválido': return 'error';
            case 'Erro na Importação': return 'error';
            case 'Cancelado': return 'default';
            default: return 'warning';
        }
    };

    const filteredParticipants = participants.filter(p =>
        !filterText ||
        p.participantCode.toLowerCase().includes(filterText.toLowerCase()) ||
        p.participantName.toLowerCase().includes(filterText.toLowerCase()) ||
        p.email?.toLowerCase().includes(filterText.toLowerCase()) ||
        p.confirmationStatus.toLowerCase().includes(filterText.toLowerCase())
    );

    const columns = [
        { header: t('goals.columns.participantCode'), accessorKey: 'participantCode' },
        { header: t('goals.columns.participantName'), accessorKey: 'participantName' },
        { header: t('goals.columns.email'), accessorKey: 'email' },
        {
            header: t('goals.columns.status'),
            accessorKey: 'confirmationStatus',
            cell: (row: Goal) => (
                <div className="flex flex-col gap-1">
                    <Badge variant={getStatusVariant(row.confirmationStatus)}>
                        {row.confirmationStatus}
                    </Badge>
                </div>
            )
        },
        {
            header: t('goals.columns.confirmedAt'),
            accessorKey: 'confirmedAt',
            cell: (row: Goal) => row.confirmedAt ? format(new Date(row.confirmedAt), 'dd/MM/yyyy HH:mm') : '-'
        },
        {
            header: '',
            accessorKey: 'actions',
            cell: (row: Goal) => (
                <div className="flex items-center gap-1">
                    {row.confirmationStatus === 'Pendente' && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResendEmail(row.id)}
                            title={t('goals.columns.resendEmail')}
                        >
                            <Mail size={16} />
                        </Button>
                    )}
                    {row.confirmationToken && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyLink(row.confirmationToken!)}
                            title={t('monitoring.copyLink')}
                        >
                            <Copy size={16} />
                        </Button>
                    )}
                </div>
            )
        },
        {
            header: t('goals.columns.observations'),
            accessorKey: 'observations',
            cell: (row: Goal) => row.observations ? (
                <div className="flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle size={14} />
                    <span>{row.observations}</span>
                </div>
            ) : '-'
        },
    ];

    return (
        <div className="space-y-6" style={{ maxWidth: '95%' }}>
            <PageHeader
                title={t('monitoring.title')}
                onBack={() => window.history.back()}
            />

            <Card>
                <div className="flex flex-wrap gap-6 justify-around py-2">
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">{t('monitoring.total')}</span>
                        <span className="font-bold text-lg">{participants.length}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">{t('monitoring.confirmed')}</span>
                        <span className="text-green-600 font-bold text-lg">{participants.filter(p => p.confirmationStatus === 'Confirmado').length}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">{t('monitoring.pending')}</span>
                        <span className="text-yellow-600 font-bold text-lg">{participants.filter(p => p.confirmationStatus === 'Pendente').length}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">{t('goals.columns.observations')}</span>
                        <span className="text-red-600 font-bold text-lg">{participants.filter(p => p.confirmationStatus === 'Erro na Importação').length}</span>
                    </div>
                </div>
            </Card>

            <Card>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-gray-700">Participantes Importados</h3>
                    <div className="w-full md:w-96">
                        <Input
                            placeholder="Buscar por código, nome, e-mail ou status..."
                            value={filterText}
                            onChange={(e) => setFilterText(e.target.value)}
                        />
                    </div>
                </div>
                <DataTable
                    columns={columns as any}
                    data={filteredParticipants}
                    loading={loading}
                    keyExtractor={(item: any) => item.id}
                />
            </Card>
        </div>
    );
};
