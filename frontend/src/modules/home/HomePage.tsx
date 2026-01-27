import { useTranslation } from 'react-i18next';

export function HomePage() {
    const { t } = useTranslation(['home']);

    return (
        <div className="p-6 flex flex-col items-center justify-center min-h-[60vh] text-center">
            <h1 className="text-3xl font-bold tracking-tight text-foreground opacity-20">
                {t('home:welcome') || 'Bem-vindo'}
            </h1>
        </div>
    );
}
