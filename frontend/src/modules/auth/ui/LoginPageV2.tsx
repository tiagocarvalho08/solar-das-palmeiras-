import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input, Button, useToast, Checkbox } from '../../../core/ui';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { useTheme } from '../../../core/theme/ThemeContext';
import { extractErrorMessage } from '../../../core/utils/error';
import { Eye, EyeOff } from 'lucide-react';

export const LoginPageV2: React.FC = () => {
    const { t } = useTranslation(['common', 'auth']);
    const [step, setStep] = useState<'LOGIN' | 'MFA' | 'FORCE_PASSWORD'>('LOGIN');
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [passwordFields, setPasswordFields] = useState({ code: '', newPassword: '', confirmPassword: '' });
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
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

    const { settings } = useTheme();
    const imagesDir = settings.imagesDirectory && settings.imagesDirectory !== '\\' ? `/${settings.imagesDirectory}` : '';

    return (
        <div
            className="min-h-screen flex items-center justify-center bg-cover bg-center bg-no-repeat transition-all duration-700"
            style={{ backgroundImage: `url('${imagesDir}/fundo-login.png')` }}
        >
            {/* Left Side: Background Image and Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
                <img
                    src={`${imagesDir}/fundo-login.png`}
                    alt="Background"
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>

                {/* Overlay Text and Branding */}
                <div className="relative z-10 flex flex-col justify-between p-12 w-full text-white">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 p-1">
                            <img src={`${imagesDir}/logo.png`} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                        <span className="font-bold text-xl tracking-tight">Plataforma Eixo</span>
                    </div>




                </div>
            </div>

            {/* Right Side: Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
                <div className="w-full max-w-md space-y-8 p-10 bg-white rounded-[2rem] shadow-xl border border-gray-100">
                    <div className="text-center lg:text-left">
                        <div className="flex justify-center lg:justify-start items-center gap-2 mb-2">
                            <img src={`${imagesDir}/logo.png`} alt="Logo" className="w-8 h-8 object-contain" />
                            <span className="font-bold text-gray-800">Eixo</span>
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900">Bem-vindo de volta!</h1>
                        <p className="text-gray-500 mt-2">Faça login para continuar na sua conta.</p>
                    </div>

                    {step === 'LOGIN' ? (
                        <form onSubmit={handleLogin} className="space-y-6">
                            <div className="space-y-4">
                                <div className="relative">
                                    <Input
                                        label="E-mail"
                                        value={credentials.username}
                                        onChange={(e: any) => setCredentials({ ...credentials, username: e.target.value })}
                                        placeholder="seu@email.com"
                                        required
                                        className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all rounded-xl"
                                    />
                                </div>
                                <div className="relative">
                                    <Input
                                        label="Senha"
                                        type={showPassword ? 'text' : 'password'}
                                        value={credentials.password}
                                        onChange={(e: any) => setCredentials({ ...credentials, password: e.target.value })}
                                        placeholder="••••••••"
                                        required
                                        className="pr-10 h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all rounded-xl"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600 focus:outline-none"
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-between">
                                <Checkbox
                                    label="Lembrar de mim"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="text-sm font-medium text-gray-700"
                                />
                                <button type="button" className="text-sm font-semibold text-primary hover:opacity-80">
                                    Esqueceu a senha?
                                </button>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl shadow-lg shadow-primary/20"
                                loading={loading}
                            >
                                Entrar na conta →
                            </Button>


                        </form>
                    ) : step === 'MFA' ? (
                        <form onSubmit={handleMfaVerify} className="space-y-6 text-center">
                            <div className="flex justify-center mb-4">
                                <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform duration-500">
                                    <img
                                        src={`${imagesDir}/logo.png`}
                                        alt="Logo"
                                        className="w-12 h-12 object-contain"
                                    />
                                </div>
                            </div>
                            <h2 className="text-xl font-bold">Verificação em Duas Etapas</h2>
                            <p className="text-gray-500 text-sm">Digite o código enviado ao seu aplicativo autenticador.</p>

                            <Input
                                label="Código de Verificação"
                                value={mfaToken}
                                onChange={(e: any) => setMfaToken(e.target.value)}
                                placeholder="000000"
                                required
                                autoFocus
                                className="text-center text-2xl tracking-widest h-14 rounded-xl"
                            />

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl"
                                loading={loading}
                            >
                                Verificar Código
                            </Button>

                            <button
                                type="button"
                                className="text-sm font-semibold text-gray-500 hover:text-gray-700"
                                onClick={() => setStep('LOGIN')}
                            >
                                Voltar para o login
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleForcePasswordChange} className="space-y-6">
                            <div className="text-center mb-6">
                                <h2 className="text-xl font-bold text-gray-900">Troca de Senha Obrigatória</h2>
                                <p className="text-gray-500 text-sm mt-2">Sua senha expirou ou uma troca foi solicitada. Digite o código enviado para seu e-mail e defina uma nova senha.</p>
                            </div>

                            <Input
                                label="Código do E-mail"
                                value={passwordFields.code}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, code: e.target.value })}
                                placeholder="000000"
                                required
                                autoFocus
                                className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all rounded-xl"
                            />

                            <Input
                                label="Nova Senha"
                                type="password"
                                value={passwordFields.newPassword}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, newPassword: e.target.value })}
                                placeholder="••••••••"
                                required
                                className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all rounded-xl"
                            />

                            <Input
                                label="Confirmar Nova Senha"
                                type="password"
                                value={passwordFields.confirmPassword}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, confirmPassword: e.target.value })}
                                placeholder="••••••••"
                                required
                                className="h-12 bg-gray-50 border-gray-200 focus:bg-white transition-all rounded-xl"
                            />

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl shadow-lg shadow-primary/20"
                                loading={loading}
                            >
                                Alterar Senha e Entrar
                            </Button>

                            <button
                                type="button"
                                className="w-full text-center text-sm font-semibold text-gray-500 hover:text-gray-700"
                                onClick={() => setStep('LOGIN')}
                            >
                                Voltar para o login
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};
