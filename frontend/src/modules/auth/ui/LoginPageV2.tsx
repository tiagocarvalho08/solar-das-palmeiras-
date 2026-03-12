import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input, Button, useToast, Checkbox } from '../../../core/ui';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../../../core/utils/error';
import { Eye, EyeOff, ShieldCheck, KeyRound } from 'lucide-react';

interface LoginPageV2Props {
    config: {
        loginImagesDir?: string;
        loginPageVersion?: string;
        [key: string]: any;
    };
}

export const LoginPageV2: React.FC<LoginPageV2Props> = ({ config }) => {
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
    const { error, success } = useToast();
    const navigate = useNavigate();

    // Helper to get image path from config or default
    const getImagePath = (filename: string) => {
        let baseDir = config?.loginImagesDir || '';
        if (!baseDir || baseDir === '\\' || baseDir === '/') return `/${filename}`;

        // Normalize slashes (replace backslashes with forward slashes)
        baseDir = baseDir.replace(/\\/g, '/');

        const cleanDir = baseDir.endsWith('/') ? baseDir.slice(0, -1) : baseDir;
        const cleanFile = filename.startsWith('/') ? filename : `/${filename}`;
        return `${cleanDir}${cleanFile}`;
    };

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

    return (
        <div className="min-h-screen flex font-sans" style={{ backgroundColor: 'var(--background-color)' }}>
            {/* Left Side: Background Image and Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
                <img
                    src={getImagePath('fundo-login.png')}
                    alt="Background"
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>
            </div>

            {/* Right Side: Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
                <div
                    className="w-full max-w-md space-y-8 p-10 rounded-[2rem] shadow-xl border"
                    style={{
                        backgroundColor: 'var(--secondary-color)',
                        borderColor: 'rgba(0,0,0,0.05)',
                        color: 'var(--text-main)'
                    }}
                >
                    <div className="text-center">
                        <div className="flex justify-center items-center gap-4 mb-4">
                            <img
                                src={getImagePath('logo.png')}
                                alt="Logo"
                                className="h-6 object-contain"
                            />
                        </div>
                        <h1 className="text-3xl font-bold leading-tight" style={{ color: 'var(--text-main)' }}>
                            Bem-vindo de volta!
                        </h1>
                        <p className="mt-2" style={{ color: 'var(--text-secondary)' }}>
                            {step === 'LOGIN' ? 'Faça login para continuar na sua conta.' :
                                step === 'MFA' ? 'Digite o código do seu autenticador.' :
                                    'Uma troca de senha foi solicitada para sua conta.'}
                        </p>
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
                                        className="h-12 transition-all rounded-xl border-gray-200"
                                        style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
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
                                        className="pr-10 h-12 transition-all rounded-xl border-gray-200"
                                        style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-[38px] opacity-50 hover:opacity-100 focus:outline-none"
                                        style={{ color: 'var(--text-secondary)' }}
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
                                    className="text-sm font-medium"
                                />
                                <button
                                    type="button"
                                    className="text-sm font-semibold hover:opacity-80"
                                    style={{ color: 'var(--primary-color)' }}
                                >
                                    Esqueceu a senha?
                                </button>
                            </div>

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl shadow-lg"
                                style={{
                                    backgroundColor: 'var(--primary-color)',
                                    boxShadow: '0 10px 15px -3px rgba(var(--primary-rgb), 0.2)'
                                }}
                                loading={loading}
                            >
                                Entrar na conta →
                            </Button>
                        </form>
                    ) : step === 'MFA' ? (
                        <form onSubmit={handleMfaVerify} className="space-y-6 text-center">
                            <div className="flex justify-center mb-4">
                                <div
                                    className="w-20 h-20 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: 'rgba(var(--primary-rgb), 0.1)' }}
                                >
                                    <ShieldCheck className="w-10 h-10" style={{ color: 'var(--primary-color)' }} />
                                </div>
                            </div>
                            <h2 className="text-xl font-bold" style={{ color: 'var(--text-main)' }}>
                                Verificação em Duas Etapas
                            </h2>

                            <Input
                                label="Código de Verificação"
                                value={mfaToken}
                                onChange={(e: any) => setMfaToken(e.target.value)}
                                placeholder="000000"
                                required
                                autoFocus
                                className="text-center text-2xl tracking-widest h-14 rounded-xl"
                                style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
                            />

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl"
                                style={{ backgroundColor: 'var(--primary-color)' }}
                                loading={loading}
                            >
                                Verificar Código
                            </Button>

                            <button
                                type="button"
                                className="text-sm font-semibold hover:opacity-80"
                                style={{ color: 'var(--text-secondary)' }}
                                onClick={() => setStep('LOGIN')}
                            >
                                Voltar para o login
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleForcePasswordChange} className="space-y-6">
                            <div className="flex justify-center mb-4">
                                <div
                                    className="w-20 h-20 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: 'rgba(var(--primary-rgb), 0.1)' }}
                                >
                                    <KeyRound className="w-10 h-10" style={{ color: 'var(--primary-color)' }} />
                                </div>
                            </div>

                            <p className="text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                                Digite o código de 6 dígitos que enviamos para o seu e-mail e defina uma nova senha de acesso.
                            </p>

                            <Input
                                label="Código de Verificação"
                                value={passwordFields.code}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, code: e.target.value })}
                                placeholder="000000"
                                required
                                autoFocus
                                className="text-center text-xl tracking-widest h-14 rounded-xl"
                                style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
                            />

                            <Input
                                label="Nova Senha"
                                type={showPassword ? 'text' : 'password'}
                                value={passwordFields.newPassword}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, newPassword: e.target.value })}
                                placeholder="••••••••"
                                required
                                className="h-12 rounded-xl"
                                style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
                                rightIcon={
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="opacity-50 hover:opacity-100"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                }
                            />

                            <Input
                                label="Confirmar Nova Senha"
                                type={showPassword ? 'text' : 'password'}
                                value={passwordFields.confirmPassword}
                                onChange={(e: any) => setPasswordFields({ ...passwordFields, confirmPassword: e.target.value })}
                                placeholder="••••••••"
                                required
                                className="h-12 rounded-xl"
                                style={{ backgroundColor: 'var(--input-bg-color)', color: 'var(--text-main)' }}
                            />

                            <Button
                                type="submit"
                                variant="primary"
                                className="w-full h-12 text-md font-bold rounded-xl"
                                style={{ backgroundColor: 'var(--primary-color)' }}
                                loading={loading}
                            >
                                Alterar Senha e Entrar
                            </Button>

                            <div className="text-center">
                                <button
                                    type="button"
                                    className="text-sm font-semibold hover:opacity-80"
                                    style={{ color: 'var(--text-secondary)' }}
                                    onClick={() => setStep('LOGIN')}
                                >
                                    Voltar para o login
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

