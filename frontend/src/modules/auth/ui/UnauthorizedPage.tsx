
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '../../../core/ui/Button';

export const UnauthorizedPage = () => {
    const { t } = useTranslation('common'); // Assumindo namespace common ou auth
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 duration-300">
                <div className="p-8 text-center">
                    <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-red-100 mb-6">
                        <ShieldAlert className="h-12 w-12 text-red-600" />
                    </div>

                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        {t('errors.unauthorized_access', 'Acesso Negado')}
                    </h1>

                    <p className="text-gray-500 mb-8">
                        {t('errors.unauthorized_message', 'Você não tem permissão para acessar este recurso. Se você acha que isso é um erro, contate seu administrador.')}
                    </p>

                    <div className="flex flex-col gap-3">
                        <Button
                            variant="primary"
                            onClick={() => navigate('/')}
                            className="w-full justify-center"
                        >
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            {t('actions.back_to_home', 'Voltar ao Início')}
                        </Button>

                        <Button
                            variant="outline"
                            onClick={() => window.history.back()}
                            className="w-full justify-center"
                        >
                            {t('actions.go_back', 'Voltar à Página Anterior')}
                        </Button>
                    </div>
                </div>
                <div className="bg-gray-50 px-8 py-4 border-t border-gray-100">
                    <p className="text-xs text-center text-gray-400">
                        Error Code: 403 Forbidden
                    </p>
                </div>
            </div>
        </div>
    );
};
