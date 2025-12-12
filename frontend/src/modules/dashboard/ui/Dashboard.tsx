import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../core/ui/Card';
import { Badge } from '../../../core/ui/Badge';

export const Dashboard: React.FC = () => {
    const { t } = useTranslation('dashboard');

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                    <Card key={i}>
                        <h3 className="text-gray-500 text-sm font-medium mb-2">{t('metrics.totalUsers')}</h3>
                        <p className="text-3xl font-bold text-gray-900">1,234</p>
                        <div className="mt-4 flex items-center gap-2">
                            <Badge variant="success" size="sm">{t('metrics.growth')}</Badge>
                        </div>
                    </Card>
                ))}
            </div>

            <Card className="h-64 flex items-center justify-center text-gray-400">
                {t('charts.placeholder')}
            </Card>
        </div>
    );
};
