import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../core/ui/Card';
import { Input } from '../../../core/ui/Input';
import { Button } from '../../../core/ui/Button';
import { AddressFields } from '../../../core/ui/AddressFields';
import type { AddressData } from '../../../core/ui/AddressFields';
import { campaignsApi } from '../api/campaignsApi';
import type { ParticipantConfirmationData } from '../api/campaignsApi';
import { useToast } from '../../../core/ui/toast/useToast';
import { Loader2, CheckCircle2 } from 'lucide-react';

export const ParticipantConfirmationPage: React.FC = () => {
    const { token } = useParams<{ token: string }>();
    const { t } = useTranslation('campaigns');
    const { success, error: toastError } = useToast();

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [data, setData] = useState<ParticipantConfirmationData | null>(null);
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState<Partial<AddressData>>({});
    const [isConfirmed, setIsConfirmed] = useState(false);

    useEffect(() => {
        if (token) {
            fetchData();
        }
    }, [token]);

    const fetchData = async () => {
        try {
            const result = await campaignsApi.getConfirmationData(token!);
            setData(result);
            setPhone(result.phoneNumber || '');
            if (result.address) {
                setAddress(result.address);
            }
            if (result.status === 'Confirmado') {
                setIsConfirmed(true);
            }
        } catch (err) {
            toastError(t('confirmation.invalidToken'));
        } finally {
            setLoading(false);
        }
    };

    const handleConfirm = async () => {
        if (!phone || !address.cep || !address.numero) {
            toastError(t('confirmation.fieldsRequired'));
            return;
        }

        setSubmitting(true);
        try {
            await campaignsApi.confirmParticipant(token!, {
                phoneNumber: phone,
                address: address
            });
            setIsConfirmed(true);
            success(t('confirmation.success'));
        } catch (err) {
            toastError(t('confirmation.error'));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="flex flex-col items-center justify-center h-screen space-y-4">
                <h1 className="text-2xl font-bold text-gray-800">{t('confirmation.notFoundTitle')}</h1>
                <p className="text-gray-500">{t('confirmation.notFoundDesc')}</p>
            </div>
        );
    }

    if (isConfirmed) {
        return (
            <div className="max-w-md mx-auto mt-20 p-8 flex flex-col items-center text-center space-y-6">
                <CheckCircle2 className="w-16 h-16 text-green-500" />
                <h1 className="text-2xl font-bold">{t('confirmation.alreadyConfirmedTitle')}</h1>
                <p className="text-gray-600">{t('confirmation.alreadyConfirmedDesc')}</p>
                <Button onClick={() => window.close()}>{t('actions.closeWindow')}</Button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 flex flex-col items-center">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-gray-900">{t('confirmation.pageTitle')}</h1>
                    <p className="text-gray-500 mt-2">{t('confirmation.pageDesc')}</p>
                </div>

                <div className="space-y-6">
                    <Card title={t('confirmation.personalData')}>
                        <div className="grid grid-cols-2 gap-4">
                            <Input label={t('fields.code')} value={data.participantCode} disabled />
                            <Input label={t('fields.name')} value={data.participantName} disabled />
                            <div className="col-span-2">
                                <Input
                                    label={t('fields.phone')}
                                    value={phone}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(e.target.value)}
                                    placeholder="(00) 0 0000-0000"
                                />
                            </div>
                        </div>
                    </Card>

                    <Card title={t('confirmation.addressData')}>
                        <AddressFields
                            value={address}
                            onChange={(addr: AddressData) => setAddress(addr)}
                        />
                    </Card>

                    <div className="flex justify-end">
                        <Button
                            variant="primary"
                            size="lg"
                            onClick={handleConfirm}
                            loading={submitting}
                            className="px-12"
                        >
                            {t('actions.confirmData')}
                        </Button>
                    </div>
                </div>

                <p className="text-center text-xs text-gray-400 mt-12 pb-8">
                    &copy; {new Date().getFullYear()} Bravo Digital | {t('legal.secureToken')}
                </p>
            </div>
        </div>
    );
};
