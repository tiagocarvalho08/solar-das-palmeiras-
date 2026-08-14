import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useConfigurationModules } from "../hooks";
import type { ConfigModule } from "../types";
import { Card } from "../../../core/ui/Card";
import { ChevronRight, Settings } from "lucide-react";
import { PageHeader } from "../../../core/ui/PageHeader";

export function ConfigurationList() {
    const { t } = useTranslation('configuration');
    const { modules, loading, error } = useConfigurationModules();
    const navigate = useNavigate();

    if (loading) return <div className="p-6">{t('loading')}</div>;
    if (error) return <div className="p-6 text-red-600">{t('error')}: {error}</div>;

    return (
        <div className="space-y-6">
            <PageHeader
                title={t('title')}
                subtitle={t('description')}
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((module: ConfigModule) => (
                    <Card
                        key={module.key}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => navigate(module.key)}
                    >
                        <div className="flex items-center justify-between p-4">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-primary-50 rounded-lg text-primary-600">
                                    <Settings className="w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-medium text-gray-900">{t(module.labelI18nKey, { ns: 'configuration' })}</h3>
                                    <p className="text-sm text-gray-500">{module.category || "Geral"}</p>
                                </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-400" />
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}
