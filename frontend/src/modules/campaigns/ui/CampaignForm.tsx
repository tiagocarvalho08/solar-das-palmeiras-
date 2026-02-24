import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Save } from 'lucide-react';
import {
    Button,
    Input,
    TextArea,
    PageHeader,
    Select,
    AsyncSelect,
    DatePicker,
    useToast
} from '../../../core/ui';
import { campaignsApi, CampaignStatus, CampaignType } from '../api/campaignsApi';
import { usersApi } from '../../users/api/usersApi';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';

interface FieldErrors {
    name?: string;
    status?: string;
    type?: string;
    startDate?: string;
    endDate?: string;
    bravoResponsibleId?: string;
    clientUnitId?: string;
    clientResponsibleId?: string;
}

/** Extrai mensagem amigável a partir do erro do axios/backend */
function getApiErrorMessage(err: any, t: (key: string) => string): string {
    if (!err?.response) {
        return t('campaigns:errors.server.network');
    }
    const status = err.response.status;
    const data = err.response.data;

    if (status === 400) {
        // O backend retorna { message, details } em validações
        if (data?.details && Array.isArray(data.details) && data.details.length > 0) {
            return data.details.join('\n');
        }
        if (typeof data?.message === 'string') {
            return data.message;
        }
        return t('campaigns:errors.server.badRequest');
    }
    if (status === 404) return t('campaigns:errors.server.notFound');
    if (status === 409) return t('campaigns:errors.server.conflict');
    if (status >= 500) return t('campaigns:errors.server.internal');

    return t('campaigns:errors.save');
}

export const CampaignForm: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const isEdit = !!id;
    const { t } = useTranslation(['campaigns', 'common']);
    const navigate = useNavigate();
    const { success, error } = useToast();

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        status: CampaignStatus.NEGOTIATION as string,
        type: CampaignType.BILLING_GOAL as string,
        startDate: '',
        endDate: '',
        bravoResponsibleId: '',
        clientUnitId: '',
        clientResponsibleId: ''
    });

    const [selectedBravoUser, setSelectedBravoUser] = useState<any>(null);
    const [selectedClientUnit, setSelectedClientUnit] = useState<any>(null);
    const [selectedClientUser, setSelectedClientUser] = useState<any>(null);

    useEffect(() => {
        if (isEdit) {
            fetchCampaign();
        }
    }, [id]);

    const fetchCampaign = async () => {
        setLoading(true);
        try {
            const campaign = await campaignsApi.getById(id!);
            setFormData({
                name: campaign.name,
                description: campaign.description || '',
                status: campaign.status,
                type: campaign.type,
                startDate: campaign.startDate,
                endDate: campaign.endDate,
                bravoResponsibleId: campaign.bravoResponsibleId,
                clientUnitId: campaign.clientUnitId,
                clientResponsibleId: campaign.clientResponsibleId
            });
            setSelectedBravoUser(campaign.bravoResponsible);
            setSelectedClientUnit(campaign.clientUnit);
            setSelectedClientUser(campaign.clientResponsible);
        } catch (err) {
            error(t('campaigns:errors.fetchOne'));
            navigate('/campaigns');
        } finally {
            setLoading(false);
        }
    };

    /** Validação client-side com mensagens i18n */
    const validateForm = (): boolean => {
        const errors: FieldErrors = {};

        if (!formData.name.trim()) {
            errors.name = t('campaigns:errors.required.name');
        }
        if (!formData.status) {
            errors.status = t('campaigns:errors.required.status');
        }
        if (!formData.type) {
            errors.type = t('campaigns:errors.required.type');
        }
        if (!formData.startDate) {
            errors.startDate = t('campaigns:errors.required.startDate');
        }
        if (!formData.endDate) {
            errors.endDate = t('campaigns:errors.required.endDate');
        }
        if (!formData.bravoResponsibleId) {
            errors.bravoResponsibleId = t('campaigns:errors.required.bravoResponsible');
        }
        if (!formData.clientUnitId) {
            errors.clientUnitId = t('campaigns:errors.required.clientUnit');
        }
        if (!formData.clientResponsibleId) {
            errors.clientResponsibleId = t('campaigns:errors.required.clientResponsible');
        }

        // Valida datas somente se ambas estiverem preenchidas
        if (formData.startDate && formData.endDate) {
            if (new Date(formData.startDate) > new Date(formData.endDate)) {
                errors.endDate = t('campaigns:errors.invalidDates');
            }
        }

        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            error(t('campaigns:errors.validation'));
            return false;
        }

        return true;
    };

    /** Limpa o erro do campo quando o usuário interage */
    const clearFieldError = (field: keyof FieldErrors) => {
        if (fieldErrors[field]) {
            setFieldErrors(prev => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setSaving(true);
        try {
            if (isEdit) {
                await campaignsApi.update(id!, formData);
                success(t('campaigns:success.update'));
            } else {
                await campaignsApi.create(formData);
                success(t('campaigns:success.create'));
            }
            navigate('/campaigns');
        } catch (err: any) {
            const msg = getApiErrorMessage(err, t);
            error(msg);
        } finally {
            setSaving(false);
        }
    };

    const loadUsers = async (q: string) => {
        try {
            const response = await usersApi.getAll({ q, limit: 10 });
            return response.data;
        } catch {
            return [];
        }
    };

    const loadUnits = async (q: string) => {
        try {
            const response = await OrganizationalUnitApi.findAll(1, 10, q);
            return response.data;
        } catch {
            return [];
        }
    };

    if (loading) return <div className="p-8 text-center">{t('common:loading')}</div>;

    return (
        <div className="p-6 space-y-6 max-w-4xl mx-auto">
            <PageHeader
                title={isEdit ? t('campaigns:edit') : t('campaigns:new')}
                subtitle={isEdit ? t('campaigns:editDescription') : t('campaigns:newDescription')}
            />

            <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <Input
                                label={t('campaigns:fields.name')}
                                value={formData.name}
                                onChange={(e) => {
                                    setFormData({ ...formData, name: e.target.value });
                                    clearFieldError('name');
                                }}
                                required
                                placeholder={t('campaigns:placeholders.name')}
                                error={fieldErrors.name}
                            />
                        </div>

                        <div className="md:col-span-2">
                            <TextArea
                                label={t('campaigns:fields.description')}
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder={t('campaigns:placeholders.description')}
                                rows={3}
                            />
                        </div>

                        <Select
                            label={t('campaigns:fields.status')}
                            value={formData.status}
                            onChange={(e) => {
                                setFormData({ ...formData, status: e.target.value });
                                clearFieldError('status');
                            }}
                            options={Object.values(CampaignStatus).map(s => ({ label: s, value: s }))}
                            required
                        />

                        <Select
                            label={t('campaigns:fields.type')}
                            value={formData.type}
                            onChange={(e) => {
                                setFormData({ ...formData, type: e.target.value });
                                clearFieldError('type');
                            }}
                            options={Object.values(CampaignType).map(tp => ({ label: tp, value: tp }))}
                            required
                        />

                        <div>
                            <DatePicker
                                label={t('campaigns:fields.startDate')}
                                value={formData.startDate}
                                onChange={(date) => {
                                    setFormData({ ...formData, startDate: date });
                                    clearFieldError('startDate');
                                }}
                                error={fieldErrors.startDate}
                            />
                        </div>

                        <div>
                            <DatePicker
                                label={t('campaigns:fields.endDate')}
                                value={formData.endDate}
                                onChange={(date) => {
                                    setFormData({ ...formData, endDate: date });
                                    clearFieldError('endDate');
                                }}
                                error={fieldErrors.endDate}
                            />
                        </div>

                        <div>
                            <AsyncSelect
                                label={t('campaigns:fields.bravoResponsible')}
                                value={selectedBravoUser}
                                loadOptions={loadUsers}
                                getOptionLabel={(u: any) => u.fullName}
                                getOptionValue={(u: any) => u.id}
                                onChange={(u: any) => {
                                    setSelectedBravoUser(u);
                                    setFormData({ ...formData, bravoResponsibleId: u?.id || '' });
                                    clearFieldError('bravoResponsibleId');
                                }}
                                placeholder={t('campaigns:placeholders.responsible')}
                            />
                            {fieldErrors.bravoResponsibleId && (
                                <p className="mt-1 text-sm text-red-600">{fieldErrors.bravoResponsibleId}</p>
                            )}
                        </div>

                        <div>
                            <AsyncSelect
                                label={t('campaigns:fields.clientUnit')}
                                value={selectedClientUnit}
                                loadOptions={loadUnits}
                                getOptionLabel={(unit: any) => unit.name}
                                getOptionValue={(unit: any) => unit.id}
                                onChange={(unit: any) => {
                                    setSelectedClientUnit(unit);
                                    setFormData({ ...formData, clientUnitId: unit?.id || '' });
                                    clearFieldError('clientUnitId');
                                }}
                                placeholder={t('campaigns:placeholders.unit')}
                            />
                            {fieldErrors.clientUnitId && (
                                <p className="mt-1 text-sm text-red-600">{fieldErrors.clientUnitId}</p>
                            )}
                        </div>

                        <div>
                            <AsyncSelect
                                label={t('campaigns:fields.clientResponsible')}
                                value={selectedClientUser}
                                loadOptions={loadUsers}
                                getOptionLabel={(u: any) => u.fullName}
                                getOptionValue={(u: any) => u.id}
                                onChange={(u: any) => {
                                    setSelectedClientUser(u);
                                    setFormData({ ...formData, clientResponsibleId: u?.id || '' });
                                    clearFieldError('clientResponsibleId');
                                }}
                                placeholder={t('campaigns:placeholders.responsible')}
                            />
                            {fieldErrors.clientResponsibleId && (
                                <p className="mt-1 text-sm text-red-600">{fieldErrors.clientResponsibleId}</p>
                            )}
                        </div>
                    </div>
                </div>

                <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => navigate('/campaigns')}
                        disabled={saving}
                    >
                        {t('common:cancel')}
                    </Button>
                    <Button
                        type="submit"
                        loading={saving}
                        disabled={saving}
                    >
                        {!saving && <Save size={18} className="mr-2" />}
                        {t('common:save')}
                    </Button>
                </div>
            </form>
        </div>
    );
};
