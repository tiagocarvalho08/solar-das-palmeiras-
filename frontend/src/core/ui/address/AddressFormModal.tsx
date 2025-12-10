import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../Modal';
import { AddressMasterApi } from '../../../modules/address/api/address-master.api';
import { AddressApi } from '../../../modules/address/api/address.api';
import type { AddressMaster } from '../../../modules/address/types';

interface AddressFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (newAddressId: string) => void;
}

export const AddressFormModal: React.FC<AddressFormModalProps> = ({ isOpen, onClose, onSuccess }) => {
    const { t } = useTranslation('address');

    const [cep, setCep] = useState('');
    const [master, setMaster] = useState<AddressMaster | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Editable fields
    const [numero, setNumero] = useState('');
    const [complemento, setComplemento] = useState('');
    const [apelido, setApelido] = useState('');

    const handleSearchCep = async () => {
        if (!cep) return;
        setLoading(true);
        setError(null);
        try {
            const data = await AddressMasterApi.findByCep(cep.replace(/\D/g, ''));
            setMaster(data);
        } catch (err) {
            setError(t('errors.cepNotFound'));
            setMaster(null);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!master) {
            setError(t('errors.masterRequired'));
            return;
        }
        if (!numero) {
            setError(t('errors.numberRequired'));
            return;
        }

        setLoading(true);
        try {
            const newAddress = await AddressApi.create({
                addressMasterId: master.id,
                numero,
                complemento,
                apelido
            });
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
                disabled={loading || !master}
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
                        <label className="block text-sm font-medium mb-1">{t('fields.cep')}</label>
                        <input
                            type="text"
                            className="w-full p-2 border rounded"
                            value={cep}
                            onChange={(e) => setCep(e.target.value)}
                            placeholder={t('placeholders.mask')}
                            maxLength={9}
                        />
                    </div>
                    <button
                        onClick={handleSearchCep}
                        className="px-4 py-2 rounded text-white mb-[1px]"
                        style={{ backgroundColor: 'var(--tertiary-color)' }}
                        disabled={loading}
                    >
                        {t('actions.searchCep')}
                    </button>
                </div>

                {error && <p className="text-red-500 text-sm">{error}</p>}

                {/* Read-Only Fields from Master */}
                {master && (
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

                {/* Editable Fields */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('fields.numero')} *</label>
                        <input
                            type="text"
                            className="w-full p-2 border rounded"
                            value={numero}
                            onChange={(e) => setNumero(e.target.value)}
                            disabled={!master}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">{t('fields.complemento')}</label>
                        <input
                            type="text"
                            className="w-full p-2 border rounded"
                            value={complemento}
                            onChange={(e) => setComplemento(e.target.value)}
                            disabled={!master}
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-sm font-medium mb-1">{t('fields.apelido')}</label>
                        <input
                            type="text"
                            className="w-full p-2 border rounded"
                            value={apelido}
                            onChange={(e) => setApelido(e.target.value)}
                            disabled={!master}
                        />
                    </div>
                </div>
            </div>
        </Modal>
    );
};
