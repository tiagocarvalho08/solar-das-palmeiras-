import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Section } from '../../../core/ui/Section';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { Select } from '../../../core/ui/Select';
import { TextArea } from '../../../core/ui/TextArea';
import { useUI } from '../../../core/contexts/UIContext';
import { usersApi } from '../../users/api/usersApi';
import type { User } from '../../users/api/usersApi';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import type { OrganizationalUnit } from '../../organizational-unit/types';
import { notificationsApi, NotificationType } from '../api/notificationsApi';
import { ArrowLeft, Send, Upload, FileType, CheckCircle, AlertTriangle } from 'lucide-react';

export const NotificationSender: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { alert } = useUI();

    const [targetType, setTargetType] = useState<'USER' | 'OU' | 'CSV'>('USER');
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [type, setType] = useState<string>(NotificationType.INFO);

    const [selectedUserId, setSelectedUserId] = useState<string>('');
    const [selectedOuId, setSelectedOuId] = useState<string>('');
    const [recursive, setRecursive] = useState(false);
    const [csvFile, setCsvFile] = useState<File | null>(null);

    const [users, setUsers] = useState<User[]>([]);
    const [ous, setOus] = useState<OrganizationalUnit[]>([]);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ successCount: number; errors: any[]; details?: { email: string; status: string }[] } | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                if (targetType === 'USER') {
                    const res = await usersApi.getAll({ limit: 1000 }); // Simple fetch for MVP
                    setUsers(res.data);
                } else if (targetType === 'OU') {
                    const res = await OrganizationalUnitApi.findAll(1, 1000);
                    setOus(res.items);
                }
            } catch (err) {
                console.error(err);
                alert({ title: t('common:error'), message: t('common:errors.loadFailed', 'Failed to load data') });
            }
        };
        loadData();
    }, [targetType, alert, t]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setResult(null);

        try {
            const formData = new FormData();
            formData.append('targetType', targetType);
            formData.append('title', title);
            formData.append('message', message);
            formData.append('type', type);

            if (targetType === 'USER') {
                if (!selectedUserId) {
                    throw new Error(t('notifications:sender.errors.noUser'));
                }
                formData.append('targetId', selectedUserId);
            } else if (targetType === 'OU') {
                if (!selectedOuId) {
                    throw new Error(t('notifications:sender.errors.noOu'));
                }
                formData.append('targetId', selectedOuId);
                formData.append('recursive', String(recursive));
            } else if (targetType === 'CSV') {
                if (!csvFile) {
                    throw new Error(t('notifications:sender.errors.noFile'));
                }
                formData.append('file', csvFile);
            }

            const response = await notificationsApi.send(formData);
            setResult(response);

            if (response.successCount > 0 && response.errors.length === 0) {
                // Clear form if full success
                setTitle('');
                setMessage('');
                setCsvFile(null);
            }

        } catch (err: any) {
            console.error(err);
            alert({ title: t('common:error'), message: err.message || t('notifications:sender.errors.sendFailed') });
        } finally {
            setLoading(false);
        }
    };

    const downloadReport = () => {
        if (!result || !result.details) return;

        const csvContent = "data:text/csv;charset=utf-8,"
            + "Email;Status\n"
            + result.details.map(d => `${d.email};${d.status}`).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "notification_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title={t('notifications:sender.title', 'Send Notifications')}
                // Deleted breadcrumbs as per component definition
                action={
                    <Button variant="secondary" onClick={() => navigate('/notifications')}>
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        {t('notifications:actions.back')}
                    </Button>
                }
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Section title={t('notifications:sender.targetSection', 'Target Selection')}>
                        <div className="flex gap-4 mb-4">
                            <label
                                className="flex items-center gap-2 cursor-pointer p-3 border border-gray-200 rounded-lg hover:opacity-80 transition-colors"
                                style={{ backgroundColor: 'var(--input-bg-color, white)' }}
                            >
                                <input
                                    type="radio"
                                    name="targetType"
                                    value="USER"
                                    checked={targetType === 'USER'}
                                    onChange={(e) => setTargetType(e.target.value as any)}
                                    className="w-4 h-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 bg-[var(--input-bg-color)]"
                                />
                                <span className="text-gray-700 font-medium">{t('notifications:sender.targetSpecificUser', 'Specific User')}</span>
                            </label>
                            <label
                                className="flex items-center gap-2 cursor-pointer p-3 border border-gray-200 rounded-lg hover:opacity-80 transition-colors"
                                style={{ backgroundColor: 'var(--input-bg-color, white)' }}
                            >
                                <input
                                    type="radio"
                                    name="targetType"
                                    value="OU"
                                    checked={targetType === 'OU'}
                                    onChange={(e) => setTargetType(e.target.value as any)}
                                    className="w-4 h-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 bg-[var(--input-bg-color)]"
                                />
                                <span className="text-gray-700 font-medium">{t('notifications:sender.targetOU', 'Organizational Unit')}</span>
                            </label>
                            <label
                                className="flex items-center gap-2 cursor-pointer p-3 border border-gray-200 rounded-lg hover:opacity-80 transition-colors"
                                style={{ backgroundColor: 'var(--input-bg-color, white)' }}
                            >
                                <input
                                    type="radio"
                                    name="targetType"
                                    value="CSV"
                                    checked={targetType === 'CSV'}
                                    onChange={(e) => setTargetType(e.target.value as any)}
                                    className="w-4 h-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 bg-[var(--input-bg-color)]"
                                />
                                <span className="text-gray-700 font-medium">{t('notifications:sender.targetCSV', 'CSV Import')}</span>
                            </label>
                        </div>

                        {targetType === 'USER' && (
                            <div className="space-y-2">
                                <Select
                                    label="Select User"
                                    value={selectedUserId}
                                    onChange={(e) => setSelectedUserId(e.target.value)}
                                    options={[
                                        { value: '', label: 'Select a user...' },
                                        ...users.map(u => ({ value: u.id, label: `${u.fullName} (${u.username})` }))
                                    ]}
                                />
                            </div>
                        )}

                        {targetType === 'OU' && (
                            <div className="space-y-4">
                                <Select
                                    label="Select Organization Unit"
                                    value={selectedOuId}
                                    onChange={(e) => setSelectedOuId(e.target.value)}
                                    options={[
                                        { value: '', label: 'Select an OU...' },
                                        ...ous.map(ou => ({ value: ou.id, label: `${ou.name} (${ou.code})` }))
                                    ]}
                                />
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={recursive}
                                        onChange={(e) => setRecursive(e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-300 text-[var(--primary-color)] focus:ring-[var(--primary-color)] bg-[var(--input-bg-color)]"
                                    />
                                    <span className="text-sm text-gray-700">Include Subordinates (Recursive)</span>
                                </label>
                            </div>
                        )}

                        {targetType === 'CSV' && (
                            <div
                                className="space-y-4 border-2 border-dashed border-gray-200 rounded-lg p-6 text-center"
                                style={{ backgroundColor: 'var(--input-bg-color, white)' }}
                            >
                                <div className="flex flex-col items-center justify-center">
                                    <Upload className="w-12 h-12 text-gray-400 mb-2" />
                                    <p className="text-sm text-gray-500 mb-2">Upload a CSV file with an 'email' column</p>
                                    <input
                                        type="file"
                                        accept=".csv"
                                        onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary hover:file:bg-primary-100"
                                    />
                                    {csvFile && <span className="mt-2 text-sm text-primary font-semibold">{csvFile.name}</span>}
                                </div>
                            </div>
                        )}
                    </Section>

                    <Section title={t('notifications:sender.contentSection', 'Message Content')}>
                        <div className="space-y-4">
                            <Input
                                label="Title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Notification Title"
                                required
                            />
                            <div className="space-y-1">
                                <TextArea
                                    label="Message"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Notification Message"
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700">Type</label>
                                <div className="flex gap-4">
                                    {Object.values(NotificationType).map((tVal) => (
                                        <label key={tVal} className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="radio"
                                                name="type"
                                                value={tVal}
                                                checked={type === tVal}
                                                onChange={(e) => setType(e.target.value)}
                                                className="w-4 h-4 text-[var(--primary-color)] focus:ring-[var(--primary-color)] border-gray-300 bg-[var(--input-bg-color)]"
                                            />
                                            <span className="text-sm capitalize">{tVal.toLowerCase()}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </Section>

                    <div className="flex justify-end">
                        <Button onClick={handleSubmit} disabled={loading} className="w-full sm:w-auto">
                            <Send className="w-4 h-4 mr-2" />
                            {loading ? t('notifications:actions.sending', 'Sending...') : t('notifications:actions.send', 'Send Notification')}
                        </Button>
                    </div>
                </div>

                <div className="space-y-6">
                    <Section title={t('notifications:sender.summary', 'Summary')}>
                        {!result ? (
                            <p className="text-sm text-gray-500 italic">{t('notifications:sender.submitToSeeResults', 'Submit the form to see results.')}</p>
                        ) : (
                            <div className="space-y-4">
                                <div className="p-4 bg-green-50 rounded-lg flex items-start gap-3">
                                    <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                                    <div>
                                        <h4 className="font-semibold text-green-900">{t('notifications:sender.success.title', 'Success')}</h4>
                                        <p className="text-green-700 text-sm">
                                            {t('notifications:sender.success.message', { count: result.successCount, defaultValue: `Successfully queued ${result.successCount} notifications.` })}
                                        </p>
                                    </div>
                                </div>

                                {result.errors.length > 0 && (
                                    <div className="p-4 bg-red-50 rounded-lg">
                                        <div className="flex items-start gap-3 mb-3">
                                            <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
                                            <div>
                                                <h4 className="font-semibold text-red-900">{t('notifications:sender.errorsTitle', 'Errors')} ({result.errors.length})</h4>
                                                <p className="text-red-700 text-sm">
                                                    {t('notifications:sender.errorsMessage', 'Some targets could not be found.')}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {result.details && (
                                    <div className="pt-2">
                                        <p className="text-sm text-gray-600 mb-2">
                                            {t('notifications:sender.stats.processed', 'Processed:')} <strong>{result.details.length}</strong> | {t('notifications:sender.stats.success', 'Success:')} <strong className="text-green-600">{result.details.filter(d => d.status === 'SUCCESS').length}</strong> | {t('notifications:sender.stats.failed', 'Failed:')} <strong className="text-red-600">{result.details.filter(d => d.status === 'NOT FOUND').length}</strong>
                                        </p>
                                        <Button size="sm" variant="secondary" onClick={downloadReport} className="w-full">
                                            <FileType className="w-4 h-4 mr-2" />
                                            {t('notifications:sender.downloadReport', 'Download Report (.csv)')}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                    </Section>
                </div>
            </div>
        </div>
    );
};
