import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Section } from '../Section';
import { AddressFormModal } from './AddressFormModal';
import { AddressApi } from '../../../modules/address/api/address.api';
import type { Address } from '../../../modules/address/types';

interface AddressSelectorSectionProps {
    mode: 'single' | 'multiple';
    value: string | string[] | null;
    onChange: (value: string | string[] | null) => void;
    allowCreate?: boolean;
    titleKey?: string;
    descriptionKey?: string;
}

export const AddressSelectorSection: React.FC<AddressSelectorSectionProps> = ({
    mode,
    value,
    onChange,
    allowCreate = true,
    titleKey = 'address.title',
    descriptionKey
}) => {
    const { t } = useTranslation('address');
    const [selectedAddresses, setSelectedAddresses] = useState<Address[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Fetch details when value changes
    useEffect(() => {
        const fetchDetails = async () => {
            const ids = Array.isArray(value) ? value : value ? [value] : [];
            if (ids.length === 0) {
                setSelectedAddresses([]);
                return;
            }

            setLoading(true);
            try {
                // Optimization: In a real app we might want a bulk get endpoint
                // For now, parallel requests are acceptable for small N
                const promises = ids.map(id => AddressApi.findOne(id));
                const results = await Promise.all(promises);
                setSelectedAddresses(results);
            } catch (err) {
                console.error('Failed to fetch address details', err);
            } finally {
                setLoading(false);
            }
        };

        fetchDetails();
    }, [value]);

    const handleAddressCreated = (newId: string) => {
        if (mode === 'single') {
            onChange(newId);
        } else {
            const current = Array.isArray(value) ? value : [];
            onChange([...current, newId]);
        }
    };

    const handleRemove = (idToRemove: string) => {
        if (mode === 'single') {
            onChange(null);
        } else {
            const current = Array.isArray(value) ? value : [];
            onChange(current.filter(id => id !== idToRemove));
        }
    };

    const formatAddress = (addr: Address) => {
        const parts = [
            addr.master?.logradouro,
            addr.numero,
            addr.complemento,
            `- ${addr.master?.bairro}`,
            `- ${addr.master?.cidade}/${addr.master?.estado}`
        ].filter(Boolean);
        return parts.join(' ');
    };

    return (
        <Section
            title={t(titleKey)}
            action={
                allowCreate ? (
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="text-sm px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                        style={{ backgroundColor: 'var(--primary-color)' }}
                    >
                        {t('addAddress')}
                    </button>
                ) : undefined
            }
        >
            <div className="space-y-4">
                {descriptionKey && (
                    <p className="text-sm text-gray-500">
                        {t(descriptionKey)}
                    </p>
                )}

                <div className="space-y-2">
                    {loading ? (
                        <div className="text-gray-500 text-sm italic p-4 text-center">Loading addresses...</div>
                    ) : selectedAddresses.length > 0 ? (
                        selectedAddresses.map(addr => (
                            <div key={addr.id} className="flex justify-between items-center p-3 border rounded bg-white hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-700">
                                <div>
                                    {addr.apelido && <div className="font-semibold text-sm">{addr.apelido}</div>}
                                    <div className="text-sm text-gray-700 dark:text-gray-300">
                                        {formatAddress(addr)}
                                    </div>
                                    <div className="text-xs text-gray-500">CEP: {addr.master?.cep}</div>
                                </div>
                                <button
                                    onClick={() => handleRemove(addr.id)}
                                    className="text-red-500 hover:text-red-700 text-sm px-2"
                                >
                                    &times;
                                </button>
                            </div>
                        ))
                    ) : (
                        <div className="text-gray-500 text-sm italic p-4 text-center border border-dashed rounded bg-gray-50/50">
                            No address selected
                        </div>
                    )}
                </div>
            </div>

            <AddressFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={handleAddressCreated}
            />
        </Section>
    );
};
