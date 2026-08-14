import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from './Input';
import { Button } from './Button';
import { AddressMasterApi } from '../../modules/address/api/address-master.api';

export interface AddressData {
    cep: string;
    logradouro: string;
    numero: string;
    complemento?: string;
    bairro: string;
    cidade: string;
    estado: string;
}

interface AddressFieldsProps {
    value?: Partial<AddressData>;
    onChange: (data: AddressData) => void;
    disabled?: boolean;
}

export const AddressFields: React.FC<AddressFieldsProps> = ({ value, onChange, disabled }) => {
    const { t } = useTranslation('address');
    const [loading, setLoading] = useState(false);
    const [localData, setLocalData] = useState<AddressData>({
        cep: value?.cep || '',
        logradouro: value?.logradouro || '',
        numero: value?.numero || '',
        complemento: value?.complemento || '',
        bairro: value?.bairro || '',
        cidade: value?.cidade || '',
        estado: value?.estado || '',
    });

    useEffect(() => {
        if (value) {
            setLocalData(prev => ({ ...prev, ...value }));
        }
    }, [value]);

    const handleCepSearch = async () => {
        const cepOnly = localData.cep.replace(/\D/g, '');
        if (cepOnly.length !== 8) return;

        setLoading(true);
        try {
            const master = await AddressMasterApi.findByCep(cepOnly);
            if (master) {
                const newData = {
                    ...localData,
                    logradouro: master.logradouro,
                    bairro: master.bairro,
                    cidade: master.cidade,
                    estado: master.estado,
                };
                setLocalData(newData);
                onChange(newData);
            }
        } catch (error) {
            console.error('CEP not found in local API, trying external', error);
            try {
                const res = await fetch(`https://brasilapi.com.br/api/cep/v1/${cepOnly}`);
                if (res.ok) {
                    const data = await res.json();
                    const newData = {
                        ...localData,
                        logradouro: data.street || '',
                        bairro: data.neighborhood || '',
                        cidade: data.city || '',
                        estado: data.state || '',
                    };
                    setLocalData(newData);
                    onChange(newData);
                } else {
                    // Tenta ViaCEP
                    const viaRes = await fetch(`https://viacep.com.br/ws/${cepOnly}/json/`);
                    const viaData = await viaRes.json();
                    if (!viaData.erro) {
                        const newData = {
                            ...localData,
                            logradouro: viaData.logradouro || '',
                            bairro: viaData.bairro || '',
                            cidade: viaData.localidade || '',
                            estado: viaData.uf || '',
                        };
                        setLocalData(newData);
                        onChange(newData);
                    }
                }
            } catch (extError) {
                console.error('External CEP fetch failed', extError);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (field: keyof AddressData, val: string) => {
        const newData = { ...localData, [field]: val };
        setLocalData(newData);
        onChange(newData);
    };

    return (
        <div className="space-y-4">
            <div className="flex gap-2 items-end">
                <div className="flex-1">
                    <Input
                        label={t('fields.cep')}
                        value={localData.cep}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('cep', e.target.value)}
                        placeholder="00000-000"
                        maxLength={9}
                        disabled={disabled}
                    />
                </div>
                <Button
                    onClick={handleCepSearch}
                    variant="secondary"
                    className="mb-[1px]"
                    style={{ height: '42px' }}
                    disabled={disabled || loading || localData.cep.length < 8}
                >
                    {loading ? '...' : t('actions.searchCep')}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                    <Input
                        label={t('fields.logradouro')}
                        value={localData.logradouro}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('logradouro', e.target.value)}
                        disabled={disabled}
                    />
                </div>
                <div>
                    <Input
                        label={t('fields.numero')}
                        value={localData.numero}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('numero', e.target.value)}
                        disabled={disabled}
                    />
                </div>
                <div>
                    <Input
                        label={t('fields.complemento')}
                        value={localData.complemento}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('complemento', e.target.value)}
                        disabled={disabled}
                    />
                </div>
                <div>
                    <Input
                        label={t('fields.bairro')}
                        value={localData.bairro}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('bairro', e.target.value)}
                        disabled={disabled}
                    />
                </div>
                <div className="flex gap-2">
                    <div className="flex-[3]">
                        <Input
                            label={t('fields.cidade')}
                            value={localData.cidade}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('cidade', e.target.value)}
                            disabled={disabled}
                        />
                    </div>
                    <div className="flex-1">
                        <Input
                            label={t('fields.estado')}
                            value={localData.estado}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleChange('estado', e.target.value)}
                            disabled={disabled}
                            maxLength={2}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};
