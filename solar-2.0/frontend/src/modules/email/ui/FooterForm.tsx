import { useNavigate, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { emailApi, type EmailFooter } from "../api/emailApi";
import { useEffect } from "react";
import { AvailableVariables } from "./AvailableVariables";
// import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { Card } from "../../../core/ui/Card";
import { Input } from "../../../core/ui/Input";
import { Toggle } from "../../../core/ui/Toggle";
import { TextArea } from "../../../core/ui/TextArea";

export function FooterForm() {
    // const { t } = useTranslation('email');
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const isEditing = !!id;

    const { control, handleSubmit, reset } = useForm<Partial<EmailFooter>>({
        defaultValues: { active: true }
    });

    useEffect(() => {
        if (id) {
            emailApi.getFooters().then(items => {
                const item = items.find(i => i.id === id);
                if (item) reset(item);
            });
        }
    }, [id, reset]);

    const onSubmit = async (data: Partial<EmailFooter>) => {
        try {
            if (isEditing) {
                await emailApi.updateFooter(id!, data);
                toast.success('Footer updated');
            } else {
                await emailApi.createFooter(data);
                toast.success('Footer created');
            }
            navigate('/email/styles');
        } catch (error: any) {
            toast.error('Operation failed');
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={isEditing ? 'Edit Footer' : 'New Footer'}
                action={
                    <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => navigate('/email/styles')}>Cancel</Button>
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
                        name="active"
                        control={control}
                        render={({ field }) => (
                            <Toggle label="Active" checked={!!field.value} onChange={field.onChange} />
                        )}
                    />
                    <Controller
                        name="content"
                        control={control}
                        rules={{ required: 'Content is required' }}
                        render={({ field, fieldState }) => (
                            <div>
                                <TextArea
                                    label="Content (HTML)"
                                    {...field}
                                    rows={10}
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
