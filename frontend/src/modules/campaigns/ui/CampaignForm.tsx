import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Save, Palette, Trophy, History as HistoryIcon } from 'lucide-react';
import {
    Button,
    Input,
    TextArea,
    PageHeader,
    Select,
    AsyncSelect,
    DatePicker,
    ColorPicker,
    FileAttachment,
    useToast
} from '../../../core/ui';
import { campaignsApi, CampaignStatus, CampaignType } from '../api/campaignsApi';
import { usersApi } from '../../users/api/usersApi';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import { driveApi } from '../../drive/api/driveApi';
import { ParticipantImportModal } from './ParticipantImportModal';
import { Users as UsersIcon, Eye as EyeIcon } from 'lucide-react';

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
        clientResponsibleId: '',
        targetProgress: 0,
        landingPageUrl: '',
        logoFileId: '' as string | undefined,
        color1: '#0066CC',
        color2: '#E63946',
        color3: '#FFFFFF',
    });

    const [selectedBravoUser, setSelectedBravoUser] = useState<any>(null);
    const [selectedClientUnit, setSelectedClientUnit] = useState<any>(null);
    const [selectedClientUser, setSelectedClientUser] = useState<any>(null);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | undefined>(undefined);
    const [isParticipantModalOpen, setIsParticipantModalOpen] = useState(false);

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
                clientUnitId: campaign.clientUnitId || '',
                clientResponsibleId: campaign.clientResponsibleId || '',
                targetProgress: campaign.targetProgress || 0,
                landingPageUrl: campaign.landingPageUrl || '',
                logoFileId: campaign.logoFileId || undefined,
                color1: campaign.color1 || '#0066CC',
                color2: campaign.color2 || '#E63946',
                color3: campaign.color3 || '#FFFFFF',
            });
            setSelectedBravoUser(campaign.bravoResponsible);
            setSelectedClientUnit(campaign.clientUnit);
            setSelectedClientUser(campaign.clientResponsible);

            // Preview do logo existente via Drive
            if (campaign.logoFileId) {
                setLogoPreviewUrl(driveApi.getDownloadUrl(campaign.logoFileId));
            }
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

    const handleViewParticipantStatus = async () => {
        try {
            const imports = await campaignsApi.getGoalImports(id!);
            // Busca a última importação de participantes (que mantemos em CampaignGoalImport com groupType PARTICIPANTES)
            const participantImport = imports.data.find(i => i.groupType === 'PARTICIPANTES');
            if (participantImport) {
                navigate(`/campaigns/${id}/monitoring/${participantImport.id}`);
            } else {
                error(t('campaigns:goals.noImports'));
            }
        } catch (err) {
            error(t('campaigns:errors.fetch'));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setSaving(true);
        try {
            // Upload do logo via Drive se houver arquivo novo
            let submitData = { ...formData };
            if (logoFile) {
                const fd = new FormData();
                fd.append('file', logoFile);
                fd.append('name', `logo-campaign-${formData.name}`);
                fd.append('description', 'Logo da campanha');
                fd.append('origin_module', 'campaigns');
                fd.append('access_type', 'public');
                const driveFile = await driveApi.upload(fd);
                submitData = { ...submitData, logoFileId: driveFile.id };
            }

            if (isEdit) {
                await campaignsApi.update(id!, submitData);
                success(t('campaigns:success.update'));
            } else {
                await campaignsApi.create(submitData);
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

            {isEdit && (
                <div className="flex gap-3 justify-end">
                    <Button variant="outline" onClick={() => navigate(`/campaigns/${id}/goals`)}>
                        <HistoryIcon size={18} className="mr-2" />
                        {t('campaigns:manageGoals')}
                    </Button>
                    <Button variant="outline" onClick={() => setIsParticipantModalOpen(true)}>
                        <UsersIcon size={18} className="mr-2" />
                        {t('campaigns:importParticipants')}
                    </Button>
                    <Button variant="outline" onClick={handleViewParticipantStatus}>
                        <EyeIcon size={18} className="mr-2" />
                        {t('campaigns:viewImportStatus')}
                    </Button>
                    <Button variant="outline" onClick={() => window.open(`/campaigns/view-ranking/${id}`, '_blank')}>
                        <Trophy size={18} className="mr-2" />
                        {t('campaigns:ranking')}
                    </Button>
                </div>
            )}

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

                    {/* ──── Meta Atingida ──── */}
                    <div className="border-t pt-6 mt-4" style={{ borderColor: 'var(--tertiary-color)' }}>
                        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2" style={{ color: 'var(--text-main)' }}>
                            <Trophy size={20} />
                            Desempenho da Campanha
                        </h3>
                        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                            Ajuste manualmente o progresso atualizado da meta (0 a 100%). Este valor reflete na vitrine.
                        </p>

                        <div className="flex items-center gap-4">
                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={formData.targetProgress}
                                onChange={(e) => setFormData({ ...formData, targetProgress: parseInt(e.target.value) })}
                                className="w-full max-w-md h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[var(--primary-color)]"
                            />
                            <span className="font-bold text-lg text-[var(--primary-color)]">
                                {formData.targetProgress}%
                            </span>
                        </div>
                    </div>

                    {/* ──── Personalização Visual ──── */}
                    <div className="border-t pt-6 mt-4" style={{ borderColor: 'var(--tertiary-color)' }}>
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-main)' }}>
                            <Palette size={20} />
                            {t('campaigns:customization.title')}
                        </h3>
                        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
                            {t('campaigns:customization.description')}
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <FileAttachment
                                    label={t('campaigns:customization.logo')}
                                    accept=".png,.jpg,.jpeg,.webp,.svg"
                                    hint={t('campaigns:customization.logoHint')}
                                    previewUrl={logoPreviewUrl}
                                    onChange={(file) => setLogoFile(file)}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <Input
                                    label="URL da Landing Page (Opcional)"
                                    type="url"
                                    placeholder="https://exemplo.com/minha-campanha"
                                    value={formData.landingPageUrl || ''}
                                    onChange={(e: any) => setFormData({ ...formData, landingPageUrl: e.target.value })}
                                />
                            </div>

                            <ColorPicker
                                label={t('campaigns:customization.color1')}
                                value={formData.color1}
                                onChange={(v) => setFormData({ ...formData, color1: v })}
                            />

                            <ColorPicker
                                label={t('campaigns:customization.color2')}
                                value={formData.color2}
                                onChange={(v) => setFormData({ ...formData, color2: v })}
                            />

                            <ColorPicker
                                label={t('campaigns:customization.color3')}
                                value={formData.color3}
                                onChange={(v) => setFormData({ ...formData, color3: v })}
                            />

                            {/* Preview de cores */}
                            <div className="flex items-center gap-2">
                                <div className="w-10 h-10 rounded-lg border" style={{ backgroundColor: formData.color1 }} />
                                <div className="w-10 h-10 rounded-lg border" style={{ backgroundColor: formData.color2 }} />
                                <div className="w-10 h-10 rounded-lg border" style={{ backgroundColor: formData.color3 }} />
                                <span className="text-xs ml-2" style={{ color: 'var(--text-secondary)' }}>
                                    {t('campaigns:customization.previewHint')}
                                </span>
                            </div>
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

            {isEdit && (
                <ParticipantImportModal
                    campaignId={id!}
                    isOpen={isParticipantModalOpen}
                    onClose={() => setIsParticipantModalOpen(false)}
                    onSuccess={(importId) => {
                        navigate(`/campaigns/${id}/monitoring/${importId}`);
                    }}
                />
            )}
        </div>
    );
};
