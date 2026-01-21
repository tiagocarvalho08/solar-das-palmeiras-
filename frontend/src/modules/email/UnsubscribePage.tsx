import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { emailApi } from './api/emailApi';
import { Card } from '../../core/ui/Card';
import { Button } from '../../core/ui/Button';
import { Mail, ShieldAlert, CheckCircle } from 'lucide-react';
import { useToast } from '../../core/ui/toast/useToast';

export const UnsubscribePage = () => {
    const { t } = useTranslation('email');
    const { success, error: toastError } = useToast();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [loading, setLoading] = useState(true);
    const [valid, setValid] = useState(false);
    const [email, setEmail] = useState('');
    const [confirmed, setConfirmed] = useState(false);

    useEffect(() => {
        if (token) {
            emailApi.checkUnsubscribeToken(token)
                .then(res => {
                    if (res.valid) {
                        setEmail(res.email);
                        setValid(true);
                    }
                })
                .catch(() => {
                    setValid(false);
                })
                .finally(() => setLoading(false));
        } else {
            setLoading(false);
            setValid(false);
        }
    }, [token]);

    const handleConfirm = async () => {
        if (!token) return;
        try {
            setLoading(true);
            await emailApi.confirmUnsubscribe(token);
            setConfirmed(true);
            success(t('email:unsubscribe.success'));
        } catch (error) {
            toastError(t('email:unsubscribe.errorMessage'));
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <Card className="w-full max-w-md p-8 text-center">
                    <p className="text-gray-500 animate-pulse">{t('email:unsubscribe.verifying')}</p>
                </Card>
            </div>
        );
    }

    if (!valid && !confirmed) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <Card className="w-full max-w-md p-8 text-center border-red-200 dark:border-red-900">
                    <div className="mx-auto w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                        <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('email:unsubscribe.error')}</h2>
                    <p className="text-gray-600 dark:text-gray-400">{t('email:unsubscribe.errorMessage')}</p>
                </Card>
            </div>
        );
    }

    if (confirmed) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <Card className="w-full max-w-md p-8 text-center border-green-200 dark:border-green-900">
                    <div className="mx-auto w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
                        <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('email:unsubscribe.success')}</h2>
                    <p className="text-gray-600 dark:text-gray-400">
                        {t('email:unsubscribe.successMessage', { email })}
                    </p>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
            <Card className="w-full max-w-md p-8 text-center">
                <div className="mx-auto w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
                    <Mail className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('email:unsubscribe.title')}</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {t('email:unsubscribe.message', { email })}
                </p>
                <Button
                    variant="danger"
                    onClick={handleConfirm}
                    className="w-full justify-center"
                >
                    {t('email:unsubscribe.confirm')}
                </Button>
            </Card>
        </div>
    );
};
