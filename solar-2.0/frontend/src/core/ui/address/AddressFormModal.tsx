import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../Modal';
import { Input } from '../Input';
import { Button } from '../Button';
import { AddressMasterApi } from '../../../modules/address/api/address-master.api';
import { AddressApi } from '../../../modules/address/api/address.api';
import type { AddressMaster } from '../../../modules/address/types';

interface AddressFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (newAddressId: string) => void;
    enderecoManual?: boolean; // Prop to enable manual entry option
}

export const AddressFormModal: React.FC<AddressFormModalProps> = ({ isOpen, onClose, onSuccess, enderecoManual }) => {
    const { t } = useTranslation('address');

    const [cep, setCep] = useState('');
    const [master, setMaster] = useState<AddressMaster | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isCepNotFound, setIsCepNotFound] = useState(false);
    const [acceptNotFound, setAcceptNotFound] = useState(false);

    // Editable fields
    const [numero, setNumero] = useState('');
    const [complemento, setComplemento] = useState('');
    const [apelido, setApelido] = useState('');

    // Manual fields (used when acceptNotFound is true)
    const [manualLogradouro, setManualLogradouro] = useState('');
    const [manualBairro, setManualBairro] = useState('');
    const [manualCidade, setManualCidade] = useState('');
    const [manualEstado, setManualEstado] = useState('');

    const handleSearchCep = async () => {
        if (!cep) return;
        setLoading(true);
        setError(null);
        setIsCepNotFound(false);
        try {
            const data = await AddressMasterApi.findByCep(cep.replace(/\D/g, ''));
            setMaster(data);
            setAcceptNotFound(false);
        } catch (err) {
            setError(t('errors.cepNotFound'));
            setMaster(null);
            setIsCepNotFound(true);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!master && !acceptNotFound) {
            setError(t('errors.masterRequired'));
            return;
        }
        if (!numero) {
            setError(t('errors.numberRequired'));
            return;
        }

        if (acceptNotFound && (!manualLogradouro || !manualBairro || !manualCidade || !manualEstado)) {
            setError('Todos os campos de endereço são obrigatórios para preenchimento manual');
            return;
        }

        setLoading(true);
        try {
            let masterId = master?.id;

            // If manual, we might need to create a master record first or handle it in backend
            // For now, let's assume we send manual data if acceptNotFound is true
            const payload: any = {
                numero,
                complemento,
                apelido
            };

            if (acceptNotFound) {
                payload.manualData = {
                    cep: cep.replace(/\D/g, ''),
                    logradouro: manualLogradouro,
                    bairro: manualBairro,
                    cidade: manualCidade,
                    estado: manualEstado
                };
            } else {
                payload.addressMasterId = masterId;
            }

            const newAddress = await AddressApi.create(payload);
            onSuccess(newAddress.id);
            onClose();
        } catch (err) {
            setError('Failed to save address');
        } finally {
            setLoading(false);
        }
    };

    const footer = (
        <>
            <button
                onClick={onClose}
                className="px-4 py-2 rounded text-gray-600 hover:bg-gray-100"
            >
                {t('actions.cancel')}
            </button>
            <button
                onClick={handleSave}
                disabled={loading || (!master && !acceptNotFound)}
                className="px-4 py-2 rounded text-white disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary-color)' }}
            >
                {loading ? '...' : t('actions.save')}
            </button>
        </>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={t('addAddress')}
            footer={footer}
            size="md"
        >
            <div className="space-y-4">
                {/* Search CEP */}
                <div className="flex gap-2 items-end">
                    <div className="flex-1">
                        <Input
                            label={t('fields.cep')}
                            value={cep}
                            onChange={(e) => setCep(e.target.value)}
                            placeholder={t('placeholders.mask')}
                            maxLength={9}
                        />
                    </div>
                    <Button
                        onClick={handleSearchCep}
                        variant="secondary"
                        className="mb-[1px]"
                        style={{ height: '42px' }}
                        disabled={loading}
                    >
                        {t('actions.searchCep')}
                    </Button>
                </div>

                {/* Option for not found CEP */}
                {enderecoManual && isCepNotFound && (
                    <div className="flex items-center gap-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                        <input
                            type="checkbox"
                            sort-id="acceptNotFound"
                            checked={acceptNotFound}
                            onChange={(e) => setAcceptNotFound(e.target.checked)}
                            className="w-4 h-4 cursor-pointer"
                        />
                        <label className="text-sm font-medium text-yellow-800 cursor-pointer" onClick={() => setAcceptNotFound(!acceptNotFound)}>
                            Aceitar CEP não encontrado
                        </label>
                    </div>
                )}

                {acceptNotFound && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded text-blue-800 text-sm flex flex-col gap-1">
                        <div className="font-bold">⚠️ Atenção</div>
                        <p>Você está cadastrando um endereço com um CEP não identificado. Certifique-se de que os dados informados estão corretos.</p>
                    </div>
                )}

                {error && !acceptNotFound && <p className="text-red-500 text-sm">{error}</p>}
                {error && acceptNotFound && <p className="text-red-500 text-sm font-bold">{error}</p>}

                {/* Read-Only Fields from Master */}
                {master && !acceptNotFound && (
                    <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded border">
                        <div className="col-span-2">
                            <label className="text-xs text-gray-500">{t('fields.logradouro')}</label>
                            <div className="font-medium">{master.logradouro}</div>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500">{t('fields.bairro')}</label>
                            <div className="font-medium">{master.bairro}</div>
                        </div>
                        <div>
                            <label className="text-xs text-gray-500">{t('fields.cidade')}/{t('fields.estado')}</label>
                            <div className="font-medium">{master.cidade}/{master.estado}</div>
                        </div>
                    </div>
                )}

                {/* Manual Fields if active */}
                {acceptNotFound && (
                    <div className="space-y-4 p-4 border rounded bg-white">
                        <Input
                            label={`${t('fields.logradouro')} *`}
                            value={manualLogradouro}
                            onChange={(e) => setManualLogradouro(e.target.value)}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <Input
                                label={`${t('fields.bairro')} *`}
                                value={manualBairro}
                                onChange={(e) => setManualBairro(e.target.value)}
                            />
                            <div className="grid grid-cols-2 gap-2">
                                <Input
                                    label={`${t('fields.cidade')} *`}
                                    value={manualCidade}
                                    onChange={(e) => setManualCidade(e.target.value)}
                                />
                                <Input
                                    label={`${t('fields.estado')} *`}
                                    value={manualEstado}
                                    onChange={(e) => setManualEstado(e.target.value)}
                                    maxLength={2}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* Editable Fields */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Input
                            label={`${t('fields.numero')} *`}
                            value={numero}
                            onChange={(e) => setNumero(e.target.value)}
                            disabled={!master && !acceptNotFound}
                        />
                    </div>
                    <div>
                        <Input
                            label={t('fields.complemento')}
                            value={complemento}
                            onChange={(e) => setComplemento(e.target.value)}
                            disabled={!master && !acceptNotFound}
                        />
                    </div>
                    <div className="col-span-2">
                        <Input
                            label={t('fields.apelido')}
                            value={apelido}
                            onChange={(e) => setApelido(e.target.value)}
                            disabled={!master && !acceptNotFound}
                        />
                    </div>
                </div>
            </div>
        </Modal>
    );
};
