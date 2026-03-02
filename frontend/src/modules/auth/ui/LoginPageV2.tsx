import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Input, Button, useToast, Checkbox } from '../../../core/ui';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { extractErrorMessage } from '../../../core/utils/error';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';

export const LoginPageV2: React.FC = () => {
    const { t } = useTranslation(['common', 'auth']);
    const [step, setStep] = useState<'LOGIN' | 'MFA'>('LOGIN');
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [mfaToken, setMfaToken] = useState('');
    const [tempToken, setTempToken] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const { error } = useToast();
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await authApi.login({ ...credentials, rememberMe });
            if (data.mfaRequired) {
                setTempToken(data.tempToken);
                setStep('MFA');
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
        <div className="min-h-screen flex bg-white font-sans text-gray-900">
            {/* Left Side: Background Image and Branding */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
                <img
                    src="/fundo-login.png"
                    alt="Background"
                    className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>

                {/* Overlay Text and Branding */}
                <div className="relative z-10 flex flex-col justify-between p-12 w-full text-white">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                            <div className="w-6 h-6 rounded-md bg-white"></div>
                        </div>
                        <span className="font-bold text-xl tracking-tight">Plataforma Eixo</span>
                    </div>

                    <div className="max-w-md">
                        <h2 className="text-4xl font-bold leading-tight mb-4 italic">
                            "O sucesso começa com um único passo. Bem-vindo de volta."
                        </h2>
                        <p className="text-white/80 font-medium">— Plataforma Eixo</p>
                    </div>

                    <div className="flex gap-8 text-sm text-white/70">
                        <div>
                            <div className="font-bold text-white text-lg">98%</div>
                            <div>Satisfação</div>
                        </div>
                        <div>
                            <div className="font-bold text-white text-lg">4.9★</div>
                            <div>Avaliação</div>
                        </div>
                        <div>
                            <div className="font-bold text-white text-lg">24/7</div>
                            <div>Suporte</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side: Login Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
                <div className="w-full max-w-md space-y-8 p-10 bg-white rounded-[2rem] shadow-xl border border-gray-100">
                    <div className="text-center lg:text-left">
                        <div className="flex justify-center lg:justify-start items-center gap-2 mb-2">
                            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-white font-bold">E</div>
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

                            <div className="relative">
                                <div className="absolute inset-0 flex items-center">
                                    <div className="w-full border-t border-gray-100"></div>
                                </div>
                                <div className="relative flex justify-center text-xs uppercase">
                                    <span className="px-4 bg-white text-gray-400 font-medium">ou entrar com</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="flex items-center justify-center gap-2 h-12 rounded-xl bg-white border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm"
                                    onClick={() => handleSocialLogin('google')}
                                >
                                    <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" className="w-5 h-5" alt="Google" />
                                    Google
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="flex items-center justify-center gap-2 h-12 rounded-xl bg-black text-white hover:bg-gray-900 border-none shadow-sm"
                                    onClick={() => { }}
                                >
                                    Apple
                                </Button>
                            </div>

                            <div className="text-center text-sm">
                                <span className="text-gray-500">Não tem uma conta? </span>
                                <button type="button" className="font-bold text-primary hover:opacity-80">
                                    Cadastre-se
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleMfaVerify} className="space-y-6 text-center">
                            <div className="flex justify-center mb-4">
                                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
                                    <ShieldCheck className="w-10 h-10 text-primary" />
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
                    )}
                </div>
            </div>
        </div>
    );
};
