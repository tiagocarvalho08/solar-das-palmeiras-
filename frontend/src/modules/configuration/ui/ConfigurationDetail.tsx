import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useModuleConfig } from "../hooks";
import { PageHeader } from "../../../core/ui/PageHeader";
import { Button } from "../../../core/ui/Button";
import { Card } from "../../../core/ui/Card";
import { Input } from "../../../core/ui/Input";
import { Toggle } from "../../../core/ui/Toggle";
import { MoneyInput } from "../../../core/ui/MoneyInput";
import { Select } from "../../../core/ui/Select";
import { ColorPicker } from "../../../core/ui/ColorPicker";
import { MultiSelect } from "../../../core/ui/MultiSelect";
import { TextArea } from "../../../core/ui/TextArea";
import clsx from "clsx";

export function ConfigurationDetail() {
    const { t } = useTranslation('configuration');
    const { moduleKey } = useParams<{ moduleKey: string }>();
    const { config, loading, error, saveConfig } = useModuleConfig(moduleKey);

    const { control, handleSubmit, reset, watch } = useForm();
    const currentValues = watch();

    useEffect(() => {
        if (config.length > 0) {
            const defaultValues: Record<string, any> = {};
            config.forEach(item => {
                let val: any = item.value ?? item.defaultValue;
                if (item.type === 'boolean') val = val === 'true';
                if (item.type === 'multiselect') {
                    val = typeof val === 'string' && val ? val.split(',') : [];
                }
                defaultValues[item.key] = val;
            });
            reset(defaultValues);
        }
    }, [config, reset]);

    const onSubmit = async (data: any) => {
        const payload = Object.entries(data).map(([key, value]) => ({
            settingKey: key,
            value: Array.isArray(value) ? value.join(',') : String(value),
        }));
        await saveConfig(payload);
    };

    const shouldShowItem = (item: any) => {
        if (!item.condition) return true;
        const dependentValue = currentValues[item.condition.key];

        // Logica simples de igualdade/diferença
        if (item.condition.operator === 'eq') {
            return dependentValue === item.condition.value;
        }
        if (item.condition.operator === 'neq') {
            return dependentValue !== item.condition.value;
        }
        return true;
    };

    if (loading) return <div className="p-6">Carregando...</div>;
    if (error) return <div className="p-6 text-red-600">Erro: {error}</div>;

    return (
        <div className="space-y-6">
            <PageHeader
                title={`Configurar ${moduleKey}`} // Translate later
                subtitle="Ajuste os parâmetros deste módulo."
                action={<Button onClick={handleSubmit(onSubmit)}>Salvar Alterações</Button>}
            />

            <Card className="p-6">
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-3xl">
                    {config.map((item) => {
                        if (!shouldShowItem(item)) return null;

                        return (
                            <div key={item.key} className={clsx("pb-4 border-b border-gray-100 last:border-0")}>
                                <Controller
                                    name={item.key}
                                    control={control}
                                    render={({ field }) => {
                                        switch (item.type) {
                                            case 'textarea':
                                                return (
                                                    <TextArea
                                                        label={t(item.labelI18nKey)}
                                                        description={item.descriptionI18nKey ? t(item.descriptionI18nKey) : undefined}
                                                        {...field}
                                                        rows={6}
                                                    />
                                                );
                                            case 'boolean':
                                                return (
                                                    <Toggle
                                                        label={t(item.labelI18nKey)}
                                                        description={item.descriptionI18nKey ? t(item.descriptionI18nKey) : undefined}
                                                        checked={!!field.value}
                                                        onChange={field.onChange}
                                                    />
                                                );
                                            case 'text':
                                            case 'email':
                                            case 'password':
                                            case 'number': // Simplification: using standard input
                                                return (
                                                    <Input
                                                        label={t(item.labelI18nKey)}
                                                        description={item.descriptionI18nKey ? t(item.descriptionI18nKey) : undefined}
                                                        {...field}
                                                        type={item.type === 'number' ? 'number' : item.type === 'password' ? 'password' : 'text'}
                                                    />
                                                );
                                            case 'money':
                                                return (
                                                    <MoneyInput
                                                        label={t(item.labelI18nKey)}
                                                        value={field.value}
                                                        onChange={(val) => field.onChange(val)}
                                                    />
                                                );
                                            case 'color':
                                                return (
                                                    <ColorPicker
                                                        label={t(item.labelI18nKey)}
                                                        value={field.value}
                                                        onChange={field.onChange}
                                                    />
                                                );
                                            case 'select':
                                            case 'multiselect':
                                                {
                                                    const selectOptions = (item.options || []).map(opt => ({ label: opt, value: opt }));
                                                    if (item.type === 'multiselect') {
                                                        return (
                                                            <MultiSelect
                                                                label={t(item.labelI18nKey)}
                                                                description={item.descriptionI18nKey ? t(item.descriptionI18nKey) : undefined}
                                                                options={selectOptions}
                                                                value={field.value || []}
                                                                onChange={field.onChange}
                                                            />
                                                        );
                                                    }
                                                    return (
                                                        <Select
                                                            label={t(item.labelI18nKey)}
                                                            value={field.value}
                                                            onChange={(e) => field.onChange(e.target.value)}
                                                            options={selectOptions}
                                                        />
                                                    );
                                                }
                                            // Add DatePicker case if needed
                                            default:
                                                return <div>Unsupported type: {item.type}</div>;
                                        }
                                    }}
                                />
                            </div>
                        )
                    })}
                </form>
            </Card>
        </div>
    );
}
