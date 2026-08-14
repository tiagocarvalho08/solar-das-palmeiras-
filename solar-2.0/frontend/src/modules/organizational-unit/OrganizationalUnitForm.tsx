import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../core/ui/Modal';
import { Input } from '../../core/ui/Input';
import { TextArea } from '../../core/ui/TextArea';
import { Select } from '../../core/ui/Select';
import { AddressSelectorSection } from '../../core/ui/address/AddressSelectorSection';
import { extractErrorMessage } from '../../core/utils/error';
import { OrganizationalUnitApi } from './api/organizational-unit.api';
import { CostCenterApi } from '../cost-center/api/cost-center.api';
import { useToast } from '../../core/ui';
import type { CreateOrganizationalUnitDto, OrganizationalUnit } from './types';
import type { CostCenter } from '../cost-center/types';

interface OrganizationalUnitFormProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    orgUnitId: string | null;
}

export const OrganizationalUnitForm: React.FC<OrganizationalUnitFormProps> = ({
    isOpen,
    onClose,
    onSuccess,
    orgUnitId
}) => {
    const { t } = useTranslation('organizationalUnit');
    const { error: toastError, success: toastSuccess } = useToast();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form fields
    const [code, setCode] = useState('');
    const [name, setName] = useState('');
    const [acronym, setAcronym] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState('');
    const [addressIds, setAddressIds] = useState<string[]>([]); // Changed to array
    const [costCenterId, setCostCenterId] = useState('');
    const [parentId, setParentId] = useState('');

    // Select options
    const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
    const [potentialParents, setPotentialParents] = useState<OrganizationalUnit[]>([]);

    useEffect(() => {
        if (isOpen) {
            loadOptions();
            if (orgUnitId) {
                loadData(orgUnitId);
            } else {
                // Ensure form is clean for new entry
                resetForm();
            }
        } else {
            // Reset form when modal closes to prevent data leak to next open
            resetForm();
        }
    }, [isOpen, orgUnitId]);

    const loadOptions = async () => {
        try {
            // Load Cost Centers (fetching all for now, assuming valid list size)
            const ccRes = await CostCenterApi.findAll(1, 100);
            setCostCenters(ccRes.data);

            // Load Potential Parents (all OUs)
            const ouRes = await OrganizationalUnitApi.findAll(1, 100);
            setPotentialParents(ouRes.data.filter(i => i.id !== orgUnitId)); // Exclude self
        } catch (err) {
            console.error('Failed to load options', err);
            toastError(t('messages.loadError') || 'Falha ao carregar opções');
        }
    };

    const loadData = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            const data = await OrganizationalUnitApi.findOne(id);
            setCode(data.code);
            setName(data.name);
            setAcronym(data.acronym);
            setDescription(data.description || '');
            setStartDate(data.startDate ? new Date(data.startDate).toISOString().split('T')[0] : '');
            setEndDate(data.endDate ? new Date(data.endDate).toISOString().split('T')[0] : '');

            // Map addresses to IDs
            const ids = data.addresses ? data.addresses.map((a: any) => a.id) : [];
            setAddressIds(ids);

            setCostCenterId(data.costCenterId);
            setParentId(data.parentId || '');
        } catch (err) {
            const msg = t('messages.loadError');
            setError(msg);
            toastError(msg);
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setCode('');
        setName('');
        setAcronym('');
        setDescription('');
        setStartDate(new Date().toISOString().split('T')[0]);
        setEndDate('');
        setAddressIds([]);
        setCostCenterId('');
        setParentId('');
        setError(null);
    };

    const handleSubmit = async () => {
        // Address is NO LONGER required
        if (!code || !name || !acronym || !startDate || !costCenterId) {
            setError(t('validation.required'));
            return;
        }

        setLoading(true);
        setError(null);

        const payload: CreateOrganizationalUnitDto = {
            code,
            name,
            acronym,
            description,
            startDate,
            endDate: endDate || undefined,
            addressIds, // Can be empty array
            costCenterId,
            parentId: parentId || undefined
        };

        try {
            if (orgUnitId) {
                await OrganizationalUnitApi.update(orgUnitId, payload);
                toastSuccess(t('messages.updateSuccess') || 'Unidade atualizada com sucesso');
            } else {
                await OrganizationalUnitApi.create(payload);
                toastSuccess(t('messages.createSuccess') || 'Unidade criada com sucesso');
            }
            onSuccess();
            onClose();
        } catch (err: any) {
            const errorMap = {
                'Code .* already exists': t('errors.codeExists'),
                'Missing required field': t('errors.missingField')
            };
            const msg = extractErrorMessage(err, t, errorMap);
            setError(msg);
            toastError(msg);
        } finally {
            setLoading(false);
        }
    };

    const footer = (
        <div className="flex justify-end gap-2">
            <button
                onClick={onClose}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                disabled={loading}
            >
                {t('actions.cancel')}
            </button>
            <button
                onClick={handleSubmit}
                className="px-4 py-2 text-white rounded shadow hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'var(--primary-color)' }}
                disabled={loading}
            >
                {loading ? '...' : t('actions.save')}
            </button>
        </div>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={orgUnitId ? t('form.titleEdit') : t('form.titleNew')}
            size="lg"
            footer={footer}
        >
            <div className="space-y-4 p-1">
                {/* ... fields ... */}
                {error && <div className="p-3 bg-red-50 text-red-600 rounded text-sm">{error}</div>}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        label={`${t('form.code')} *`}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder={t('form.placeholders.code')}
                        maxLength={20}
                    />
                    <Input
                        label={`${t('form.acronym')} *`}
                        value={acronym}
                        onChange={(e) => setAcronym(e.target.value)}
                        placeholder={t('form.placeholders.acronym')}
                        maxLength={20}
                    />
                </div>

                <Input
                    label={`${t('form.name')} *`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('form.placeholders.name')}
                    maxLength={255}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Select
                        label={`${t('form.costCenter')} *`}
                        value={costCenterId}
                        onChange={(e) => setCostCenterId(e.target.value)}
                        options={[
                            { value: '', label: t('form.placeholders.selectCostCenter') },
                            ...costCenters.map(cc => ({ value: cc.id, label: `${cc.code} - ${cc.name}` }))
                        ]}
                    />
                    <Select
                        label={t('form.parent')}
                        value={parentId}
                        onChange={(e) => setParentId(e.target.value)}
                        options={[
                            { value: '', label: t('form.placeholders.selectParent') },
                            ...potentialParents.map(ou => ({ value: ou.id, label: `${ou.code} - ${ou.name}` }))
                        ]}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                        label={`${t('form.startDate')} *`}
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                    />
                    <Input
                        label={t('form.endDate')}
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                    />
                </div>

                <AddressSelectorSection
                    mode="multiple"
                    value={addressIds}
                    onChange={(val) => setAddressIds(val as string[])}
                    title={t('form.addressSection')}
                    allowCreate={true}
                />

                <TextArea
                    label={t('form.description')}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t('form.placeholders.description')}
                    rows={3}
                    maxLength={1000}
                />
            </div>
        </Modal>
    );
};
