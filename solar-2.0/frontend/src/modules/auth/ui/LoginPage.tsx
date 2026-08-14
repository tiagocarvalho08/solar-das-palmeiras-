import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, Input, Button, useToast, Checkbox } from '../../../core/ui';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../../../core/utils/error';
import { LogIn, ShieldCheck, Mail, Globe } from 'lucide-react';
import { LoginPageV2 } from './LoginPageV2';

export const LoginPageV1: React.FC = () => {
    const { t } = useTranslation(['common', 'auth']);
    const [step, setStep] = useState<'LOGIN' | 'MFA' | 'FORCE_PASSWORD'>('LOGIN');
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [passwordFields, setPasswordFields] = useState({ code: '', newPassword: '', confirmPassword: '' });
    const [rememberMe, setRememberMe] = useState(false);
    const [mfaToken, setMfaToken] = useState('');
    const [tempToken, setTempToken] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const { success, error } = useToast();
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await authApi.login({ ...credentials, rememberMe });
            if (data.mfaRequired) {
                setTempToken(data.tempToken);
                setStep('MFA');
            } else if (data.passwordChangeRequired) {
                setTempToken(data.tempToken);
                setStep('FORCE_PASSWORD');
            } else {
                login(data);
                navigate('/');
            }
        } catch (err: any) {
            error(extractErrorMessage(err, t));
        } finally {
            setLoading(false);
        }
    };

    const handleForcePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordFields.newPassword !== passwordFields.confirmPassword) {
            return error(t('auth:errors.passwordsDoNotMatch'));
        }
        setLoading(true);
        try {
            const { data } = await authApi.verifyForcePasswordChange({
                tempToken,
                code: passwordFields.code,
                newPassword: passwordFields.newPassword
            });
            success(t('auth:success.passwordChanged'));
            login(data);
            navigate('/');
        } catch (err: any) {
            error(extractErrorMessage(err, t));
        } finally {
            setLoading(false);
        }
    };

    const handleMfaVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await authApi.verifyMfa({ tempToken, token: mfaToken });
            login(data);
            navigate('/');
        } catch (err: any) {
            error(extractErrorMessage(err, t));
        } finally {
            setLoading(false);
        }
    };

    const handleSocialLogin = (provider: 'google' | 'microsoft') => {
        window.location.href = `/api/v1/auth/${provider}`;
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 font-sans">
            <Card className="w-full max-w-md p-8 shadow-2xl border-slate-700 bg-slate-800/50 backdrop-blur-xl rounded-2xl">
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
                        <LogIn className="text-white w-8 h-8" />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Portal Modular</h1>
                    <p className="text-slate-400 text-sm italic">
                        {step === 'LOGIN' ? 'Entre com sua conta para continuar' : 'Digite o código do seu autenticador'}
                    </p>
                </div>

                {step === 'LOGIN' ? (
                    <form onSubmit={handleLogin} className="space-y-4">
                        <Input
                            label="Usuário"
                            value={credentials.username}
                            onChange={(e: any) => setCredentials({ ...credentials, username: e.target.value })}
                            placeholder="Seu usuário"
                            required
                        />
                        <Input
                            label="Senha"
                            type="password"
                            value={credentials.password}
                            onChange={(e: any) => setCredentials({ ...credentials, password: e.target.value })}
                            placeholder="Sua senha"
                            required
                        />
                        <div className="flex items-center justify-between">
                            <Checkbox
                                label={t('auth:login.remember_me')}
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                            />
                        </div>
                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full h-12 text-md font-semibold mt-4"
                            loading={loading}
                        >
                            Entrar
                        </Button>

                        <div className="relative my-8">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-slate-700"></div>
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="px-2 bg-slate-800 text-slate-500">Ou entre com</span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex items-center justify-center gap-2 h-10"
                                onClick={() => handleSocialLogin('google')}
                            >
                                <Globe className="w-4 h-4" /> Google
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex items-center justify-center gap-2 h-10"
                                onClick={() => handleSocialLogin('microsoft')}
                            >
                                <Mail className="w-4 h-4" /> Microsoft
                            </Button>
                        </div>

                        <div className="mt-6 text-center">
                            <button
                                type="button"
                                className="text-sm text-primary hover:opacity-80 transition-colors font-medium"
                                onClick={() => success('Solicitação de acesso enviada ao administrador!')}
                            >
                                Não tem uma conta? Solicitar Acesso
                            </button>
                        </div>
                    </form>
                ) : step === 'MFA' ? (
                    <form onSubmit={handleMfaVerify} className="space-y-4">
                        <div className="flex justify-center mb-6">
                            <ShieldCheck className="w-16 h-16 text-primary opacity-50" />
                        </div>
                        <Input
                            label="Código de Verificação"
                            value={mfaToken}
                            onChange={(e: any) => setMfaToken(e.target.value)}
                            placeholder="000000"
                            required
                            autoFocus
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full h-12 text-md font-semibold mt-4"
                            loading={loading}
                        >
                            Verificar
                        </Button>
                        <Button
                            type="button"
                            variant="secondary"
                            className="w-full h-10"
                            onClick={() => setStep('LOGIN')}
                        >
                            Voltar para o login
                        </Button>
                    </form>
                ) : (
                    <form onSubmit={handleForcePasswordChange} className="space-y-4">
                        <div className="flex justify-center mb-6">
                            <ShieldCheck className="w-16 h-16 text-primary opacity-50" />
                        </div>
                        <p className="text-slate-400 text-sm text-center mb-4">
                            Sua senha expirou ou uma troca foi solicitada. Digite o código enviado para seu e-mail e defina uma nova senha.
                        </p>
                        <Input
                            label="Código do E-mail"
                            value={passwordFields.code}
                            onChange={(e: any) => setPasswordFields({ ...passwordFields, code: e.target.value })}
                            placeholder="000000"
                            required
                            autoFocus
                        />
                        <Input
                            label="Nova Senha"
                            type="password"
                            value={passwordFields.newPassword}
                            onChange={(e: any) => setPasswordFields({ ...passwordFields, newPassword: e.target.value })}
                            placeholder="••••••••"
                            required
                        />
                        <Input
                            label="Confirmar Nova Senha"
                            type="password"
                            value={passwordFields.confirmPassword}
                            onChange={(e: any) => setPasswordFields({ ...passwordFields, confirmPassword: e.target.value })}
                            placeholder="••••••••"
                            required
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            className="w-full h-12 text-md font-semibold mt-4"
                            loading={loading}
                        >
                            Alterar Senha e Entrar
                        </Button>
                        <Button
                            type="button"
                            variant="secondary"
                            className="w-full h-10"
                            onClick={() => setStep('LOGIN')}
                        >
                            Voltar para o login
                        </Button>
                    </form>
                )}

                <div className="mt-8 text-center border-t border-slate-700/50 pt-4">
                    <p className="text-slate-500 text-xs italic">
                        &copy; 2026 Eixo Tecnologia. Todos os direitos reservados.
                    </p>
                </div>
            </Card>
        </div>
    );
};

export const LoginPage: React.FC = () => {
    const [config, setConfig] = useState<any>(null);
    const [version, setVersion] = useState<'V1' | 'V2' | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchConfig = async () => {
            try {
                const { data } = await authApi.getAuthConfig();
                setConfig(data);
                setVersion(data.loginPageVersion || 'V1');
            } catch (err) {
                console.error('Failed to fetch auth config, defaulting to V1');
                setVersion('V1');
            } finally {
                setLoading(false);
            }
        };
        fetchConfig();
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-900">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return version === 'V2' ? <LoginPageV2 config={config} /> : <LoginPageV1 />;
};
