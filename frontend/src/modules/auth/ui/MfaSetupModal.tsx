import { useState } from 'react';
import { Dialog } from '@headlessui/react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import axios from 'axios';
import { X, CheckCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';



interface MfaSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    enforced?: boolean;
}

export function MfaSetupModal({ isOpen, onClose, enforced = false }: MfaSetupModalProps) {
    const { login, logout } = useAuth();
    const [step, setStep] = useState<'generate' | 'verify' | 'success'>('generate');
    const [secret, setSecret] = useState<string>('');
    const [qrUrl, setQrUrl] = useState<string>('');
    const [token, setToken] = useState<string>('');
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState(false);

    const getAuthHeader = () => {
        const token = localStorage.getItem('access_token');
        return { Authorization: `Bearer ${token}` };
    };

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/v1/auth/mfa/setup', { headers: getAuthHeader() });
            setSecret(res.data.base32);
            setQrUrl(res.data.otpauthUrl);
            setStep('verify');
        } catch (err) {
            console.error(err);
            setError('Erro ao gerar segredo MFA.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await axios.post('/api/v1/auth/mfa/enable', { secret, token }, { headers: getAuthHeader() });
            login(res.data);
            setStep('success');
        } catch (err) {
            console.error(err);
            setError('Token inválido. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        if (!enforced) {
            onClose();
        }
    };

    return (
        <Dialog open={isOpen} onClose={handleClose} className="relative z-50">
            <div className="fixed inset-0 bg-black/30" aria-hidden="true" />

            <div className="fixed inset-0 flex items-center justify-center p-4">
                <Dialog.Panel className="w-full max-w-md rounded bg-white p-6 shadow-xl">
                    <div className="flex justify-between items-center mb-4">
                        <Dialog.Title className="text-lg font-bold">Configurar MFA {enforced && '(Obrigatório)'}</Dialog.Title>
                        {!enforced && (
                            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                                <X className="w-5 h-5" />
                            </button>
                        )}
                        {enforced && (
                            <button onClick={logout} className="text-red-500 hover:text-red-700 flex items-center text-sm">
                                <LogOut className="w-4 h-4 mr-1" /> Sair
                            </button>
                        )}
                    </div>

                    {step === 'generate' && (
                        <div className="space-y-4">
                            <p className="text-gray-600">
                                A autenticação de dois fatores adiciona uma camada extra de segurança à sua conta.
                            </p>
                            <Button onClick={handleGenerate} loading={loading} className="w-full">
                                Começar Configuração
                            </Button>
                        </div>
                    )}

                    {step === 'verify' && (
                        <div className="space-y-4">
                            <div className="flex justify-center p-4 bg-gray-50 rounded">
                                <QRCodeSVG value={qrUrl} size={200} />
                            </div>
                            <p className="text-sm text-center text-gray-500">
                                Escaneie o QR Code com seu aplicativo autenticador (Google/Microsoft Authenticator).
                            </p>

                            <div className="text-xs text-center font-mono bg-gray-100 p-2 rounded">
                                {secret}
                            </div>

                            <Input
                                label="Código de 6 dígitos"
                                value={token}
                                onChange={(e) => setToken(e.target.value)}
                                placeholder="000000"
                                maxLength={6}
                            />

                            {error && <p className="text-red-600 text-sm">{error}</p>}

                            <Button onClick={handleVerify} loading={loading} className="w-full">
                                Ativar MFA
                            </Button>
                        </div>
                    )}

                    {step === 'success' && (
                        <div className="flex flex-col items-center space-y-4 py-6">
                            <div className="rounded-full bg-green-100 p-3">
                                <CheckCircle className="w-12 h-12 text-green-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900">MFA Ativado!</h3>
                            <p className="text-center text-sm text-gray-600">
                                Sua conta agora está protegida com autenticação de dois fatores.
                            </p>
                            <Button onClick={onClose} className="w-full mt-4">
                                Concluir
                            </Button>
                        </div>
                    )}
                </Dialog.Panel>
            </div>
        </Dialog>
    );
}
