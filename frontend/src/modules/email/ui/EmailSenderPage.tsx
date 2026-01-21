import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { emailApi } from '../api/emailApi';
import type { EmailTemplate } from '../api/emailApi';
import { useToast } from '../../../core/ui/toast/useToast';
import { Card } from '../../../core/ui/Card';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { Select } from '../../../core/ui/Select';
import { TextArea } from '../../../core/ui/TextArea';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Send, FileJson, Code, Mail } from 'lucide-react';
import { extractErrorMessage } from '../../../core/utils/error';

interface SenderForm {
    to: string;
    subject: string;
    templateKey?: string;
    body?: string;
    contextJson?: string;
}

export const EmailSenderPage = () => {
    const { t } = useTranslation('email');
    const { register, handleSubmit, formState: { errors } } = useForm<SenderForm>();
    const { success, error } = useToast();

    const [templates, setTemplates] = useState<EmailTemplate[]>([]);
    const [loading, setLoading] = useState(false);
    const [mode, setMode] = useState<'template' | 'raw'>('template');

    useEffect(() => {
        emailApi.getTemplates().then(setTemplates).catch(() => { });
    }, []);

    const onSubmit = async (data: SenderForm) => {
        setLoading(true);
        try {
            let context = {};
            if (data.contextJson) {
                try {
                    context = JSON.parse(data.contextJson);
                } catch (e) {
                    error(t('email:sender.jsonError'));
                    setLoading(false);
                    return;
                }
            }

            if (mode === 'raw' && data.body) {
                context = { ...context, body: data.body };
            }

            await emailApi.sendEmail({
                to: data.to,
                subject: data.subject,
                templateKey: mode === 'template' ? data.templateKey : undefined,
                context
            });

            success(t('email:sender.success'));
        } catch (err: any) {
            console.error(err);
            const errorMap = {
                'to must be an email': t('email:sender.errors.invalidEmail'),
                'errors.emailBlocked': t('email:sender.errors.emailBlocked')
            };
            error(extractErrorMessage(err, t, errorMap));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <PageHeader
                title={t('email:sender.title')}
                subtitle={t('email:sender.subtitle')}
            />

            <Card className="max-w-3xl">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            label={t('email:sender.to')}
                            {...register('to', { required: true })}
                            error={errors.to ? 'Required' : undefined}
                            placeholder="user@example.com"
                            leftIcon={<Mail className="w-4 h-4" />}
                        />
                        <Input
                            label={t('email:sender.subject')}
                            {...register('subject', { required: true })}
                            error={errors.subject ? 'Required' : undefined}
                            placeholder="Hello World"
                        />
                    </div>

                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <div className="flex gap-4 mb-4">
                            <Button
                                type="button"
                                variant={mode === 'template' ? 'primary' : 'secondary'}
                                onClick={() => setMode('template')}
                                className="flex-1"
                            >
                                {t('email:sender.modeTemplate')}
                            </Button>
                            <Button
                                type="button"
                                variant={mode === 'raw' ? 'primary' : 'secondary'}
                                onClick={() => setMode('raw')}
                                className="flex-1"
                            >
                                <Code className="w-4 h-4 mr-2" />
                                {t('email:sender.modeRaw')}
                            </Button>
                        </div>

                        {mode === 'template' ? (
                            <Select
                                label={t('email:sender.template')}
                                {...register('templateKey')}
                                options={templates.map(t => ({ label: t.name, value: t.name }))}
                            />
                        ) : (
                            <TextArea
                                label={t('email:sender.body')}
                                {...register('body')}
                                rows={8}
                                placeholder="<h1>HTML Content</h1>"
                            />
                        )}
                    </div>

                    <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                        <div className="flex items-center gap-2 mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                            <FileJson className="w-4 h-4" />
                            {t('email:sender.context')}
                        </div>
                        <TextArea
                            {...register('contextJson')}
                            rows={4}
                            placeholder='{ "name": "John Doe", "variable": "value" }'
                            className="font-mono text-sm"
                        />
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button type="submit" loading={loading} icon={<Send className="w-4 h-4" />}>
                            {t('email:sender.send')}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};
