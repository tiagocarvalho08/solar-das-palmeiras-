import { useNavigate, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { emailApi, type EmailTemplate } from "../api/emailApi";
import { useEffect, useState } from "react";
import { AvailableVariables } from "./AvailableVariables";
// import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { Card } from "../../../core/ui/Card";
import { Input } from "../../../core/ui/Input";
import { Toggle } from "../../../core/ui/Toggle";
import { TextArea } from "../../../core/ui/TextArea";
import { Select } from "../../../core/ui/Select";

export function TemplateForm() {
    // const { t } = useTranslation('email');
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEditing = !!id;

    const { control, handleSubmit, reset } = useForm<Partial<EmailTemplate>>({
        defaultValues: {
            active: true,
            language: 'pt-BR'
        }
    });

    const [headers, setHeaders] = useState<{ value: string; label: string }[]>([]);
    const [footers, setFooters] = useState<{ value: string; label: string }[]>([]);

    useEffect(() => {
        Promise.all([
            emailApi.getHeaders(),
            emailApi.getFooters()
        ]).then(([h, f]) => {
            setHeaders(h.filter(x => x.active).map(x => ({ value: x.id, label: x.name })));
            setFooters(f.filter(x => x.active).map(x => ({ value: x.id, label: x.name })));
        });
    }, []);

    useEffect(() => {
        if (id) {
            emailApi.getTemplates().then(templates => {
                const item = templates.find(t => t.id === id);
                if (item) {
                    reset({
                        ...item,
                        headerId: item.header?.id,
                        footerId: item.footer?.id
                    });
                }
            });
        }
    }, [id, reset]);

    const onSubmit = async (data: Partial<EmailTemplate>) => {
        try {
            if (isEditing) {
                await emailApi.updateTemplate(id!, data);
                toast.success('Template updated');
            } else {
                await emailApi.createTemplate(data);
                toast.success('Template created');
            }
            navigate('/email/templates');
        } catch (error: any) {
            toast.error('Operation failed: ' + (error.response?.data?.message || 'Unknown error'));
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={isEditing ? 'Edit Template' : 'New Template'}
                action={
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => navigate('/email/templates')}>Cancel</Button>
                        <Button onClick={handleSubmit(onSubmit)}>Save</Button>
                    </div>
                }
            />

            <Card className="p-6 max-w-4xl">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <Controller
                        name="name"
                        control={control}
                        rules={{ required: 'Name is required' }}
                        render={({ field, fieldState }) => (
                            <Input label="Name" {...field} error={fieldState.error?.message} />
                        )}
                    />
                    <Controller
                        name="subject"
                        control={control}
                        rules={{ required: 'Subject is required' }}
                        render={({ field, fieldState }) => (
                            <Input label="Subject" {...field} error={fieldState.error?.message} />
                        )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <Controller
                            name="language"
                            control={control}
                            render={({ field }) => (
                                <Input label="Language" {...field} />
                            )}
                        />
                        <Controller
                            name="active"
                            control={control}
                            render={({ field }) => (
                                <div className="pt-8">
                                    <Toggle label="Active" checked={!!field.value} onChange={field.onChange} />
                                </div>
                            )}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <Controller
                            name="headerId"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    label="Header"
                                    options={headers}
                                    placeholder="Select a Header..."
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                        <Controller
                            name="footerId"
                            control={control}
                            render={({ field }) => (
                                <Select
                                    label="Footer"
                                    options={footers}
                                    placeholder="Select a Footer..."
                                    value={field.value || ''}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </div>
                    <Controller
                        name="body"
                        control={control}
                        rules={{ required: 'Body is required' }}
                        render={({ field, fieldState }) => (
                            <div>
                                <TextArea
                                    label="Body (HTML supported)"
                                    {...field}
                                    rows={15}
                                    error={fieldState.error?.message}
                                />
                                <AvailableVariables />
                            </div>
                        )}
                    />
                </form>
            </Card>
        </div>
    );
}
