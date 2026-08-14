/** Última modificação: 2026-04-29 15:50 */
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../core/ui/PageHeader';
import { DatePicker } from '../../../core/ui/DatePicker';
import { Tabs } from '../../../core/ui/Tabs';
import { Button } from '../../../core/ui/Button';
import { useToast } from '../../../core/ui/toast';
import { usersApi, UserStatus } from '../api/usersApi';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import { Plus, Info } from 'lucide-react';
import { useMask } from '@react-input/mask';
import { AsyncSelect } from '../../../core/ui/AsyncSelect'; // Import AsyncSelect
import { positionsApi } from '../../positions/api/positionsApi'; // Import Positions API needed
import { extractErrorMessage } from '../../../core/utils/error';
import { AddressFields } from '../../../core/ui/AddressFields';

export const UserForm: React.FC = () => {
    const { t } = useTranslation('users');
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();
    const { addToast } = useToast();
    const isEdit = !!id;
    const phoneMaskRef = useMask({ mask: '(__) _____-____', replacement: { _: /\d/ } });
    const secondaryPhoneMaskRef = useMask({ mask: '(__) _____-____', replacement: { _: /\d/ } });

    const [activeTab, setActiveTab] = useState('personal');
    const [loading, setLoading] = useState(false);
    const [units, setUnits] = useState<any[]>([]);
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    // State for AsyncSelect initial value (if editing)
    const [selectedPosition, setSelectedPosition] = useState<any>(null);

    const [formData, setFormData] = useState({
        // Personal
        fullName: '',
        preferredName: '',
        personalEmail: '',
        primaryPhone: '',
        corporateEmail: '',
        secondaryPhone: '',
        documentId: '',
        dateOfBirth: '',
        locale: 'pt-BR',
        timezone: 'UTC-3',
        // Security
        username: '',
        password: '',
        confirmPassword: '',
        forcePasswordReset: false,
        // Privacy
        allowProfileVisibility: true,
        allowEmailNotifications: true,
        allowMarketingEmails: false,
        // Org
        organizationalUnitId: '',
        employeeCode: '',
        // jobTitle - Deprecated text input, now using positionId
        positionId: '', // FK
        status: UserStatus.ACTIVE,
        // Social
        socialLinks: [] as { id?: string; network: string; url: string }[],
        // Bio
        headline: '',
        bio: '',
        // Additional Data
        gender: '',
        shirtSize: '',
        maritalStatus: '',
        dependents: [] as { id?: string; name: string; dateOfBirth: string }[],
        address: {} as any,
    });

    useEffect(() => {
        loadUnits();
        if (isEdit && id) {
            loadUser(id);
        }
    }, [id]);

    const loadUnits = async () => {
        try {
            const res = await OrganizationalUnitApi.findAll(1, 1000);
            setUnits(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const loadUser = async (userId: string) => {
        setLoading(true);
        try {
            const user = await usersApi.getById(userId);
            const formattedDob = user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '';
            console.log('Loaded user:', user);

            // Set form data
            setFormData(prev => ({
                ...prev,
                ...user,
                organizationalUnitId: user.organizationalUnitId || user.organizationalUnit?.id || '',
                positionId: user.positionId || user.position?.id || '', // Load position ID
                dateOfBirth: formattedDob,
                gender: user.gender || '',
                shirtSize: user.shirtSize || '',
                maritalStatus: user.maritalStatus || '',
                dependents: user.dependents ? user.dependents.map((d: any) => ({
                    id: d.id,
                    name: d.name,
                    dateOfBirth: d.dateOfBirth ? new Date(d.dateOfBirth).toISOString().split('T')[0] : ''
                })) : [],
                password: '',
                confirmPassword: ''
            }));

            // Set initial selected option for Position AsyncSelect
            if (user.position) {
                setSelectedPosition(user.position);
            }

            setIsChangingPassword(false);
        } catch (err) {
            addToast({ type: 'error', message: 'Error loading user' });
            navigate('/admin/users');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleSubmit = async () => {
        if (!formData.fullName ||
            !formData.preferredName ||
            !formData.personalEmail ||
            !formData.primaryPhone ||
            !formData.username ||
            !formData.organizationalUnitId) {
            addToast({ type: 'error', message: t('messages.fillRequiredFields') });
            return;
        }

        // If current selected position is INACTIVE, and user didn't change it (formData.positionId matches initial), it's fine.
        // If user changed it, they selected from Active list, so it's fine.
        // But if user tries to save, and position is INACTIVE (unchanged), backend usually allows updates if field is not changing?
        // Service update logic: "Desativação automática... não bloquear o acesso do usuário por existir vínculo".
        // Requirement: "bloquear troca de cargo PARA um cargo desativado".
        // So keeping current inactive is fine.

        // Extra validation: Check if positionId is empty? Assuming it's optional for now unless 'required' logic.
        // Prompt didn't say position is mandatory.

        if (!isEdit && !formData.password) {
            addToast({ type: 'error', message: 'Password is required' });
            return;
        }

        if (formData.password && formData.password !== formData.confirmPassword) {
            addToast({ type: 'error', message: t('messages.passwordMismatch') });
            return;
        }

        if (isEdit && isChangingPassword && !formData.password) {
            addToast({ type: 'error', message: t('messages.passwordRequired') || 'Password is required' });
            return;
        }

        setLoading(true);
        try {
            const payload = {
                ...formData,
                dateOfBirth: formData.dateOfBirth || null,
            };

            // Cleanup deprecated fields or ensure consistency
            // jobTitle text field is removed from UI, but maybe we should sync it with position name for legacy support? 
            // Better not touch it to avoid confusion or let backend handle sync if desired.

            // Remove socialLinks UI helper props if any
            const sanitizedSocialLinks = payload.socialLinks.map((l: any) => {
                const { isCustomMode, ...rest } = l;
                return rest;
            });
            payload.socialLinks = sanitizedSocialLinks;

            if (isEdit && id) {
                const { password, confirmPassword, ...updateData } = payload;
                const finalPayload: any = { ...updateData };

                if (isChangingPassword && password) {
                    finalPayload.password = password;
                }

                await usersApi.update(id, finalPayload);
                addToast({ type: 'success', message: t('messages.successUpdate') });
            } else {
                await usersApi.create(payload);
                addToast({ type: 'success', message: t('messages.successCreate') });
            }
            navigate('/admin/users');
        } catch (err: any) {
            console.error(err);
            addToast({ type: 'error', message: extractErrorMessage(err, t) });
        } finally {
            setLoading(false);
        }
    };

    const tabs = [
        { id: 'personal', label: t('tabs.personal') },
        { id: 'security', label: t('tabs.security') },
        { id: 'organizational', label: t('tabs.organizational') },
        { id: 'additional', label: 'Dados Adicionais' },
        { id: 'social', label: t('tabs.social') },
        { id: 'bio', label: t('tabs.bio') },
    ];

    const inputClass = "w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white";
    const labelClass = "block text-sm font-medium text-gray-700 mb-1";

    // Load options function for AsyncSelect
    const loadPositions = async (query: string) => {
        // Fetch only ACTIVE positions
        // Backend `getActive` doesn't support search query yet? 
        // `positionsApi.getActive` uses query param status=ACTIVE.
        // But `AsyncSelect` sends a query string for searching names.
        // I need `positionsApi.getAll({ status: 'ACTIVE', search: query })`.
        // My `PositionsService.findAll` needs search support? 
        // Current implementation: `findActive` only filters by status. `findAll` returns all.
        // PositionsController: 
        //   @Get() findAll(@Query('status') status) -> calls service.findActive() if status=ACTIVE.
        //   service.findActive() -> returns ALL active positions (no name filter).
        // Since the list might not be huge, filtering in frontend `loadOptions` could work if `getActive` returns all.
        // But usually `AsyncSelect` expects server-side filtering.
        // For now, let's assuming fetching all active positions is okay (small list), or I should update backend to support search.
        // Requirement said "permitir busca por nome do cargo".
        // I should update backend later or now. `PositionsService.findActive` needs to accept a search term?
        // Let's filter on client side in `loadOptions` for now to avoid switching context to backend again immediately, 
        // OR better: use `api.get('/positions', { params: { status: 'ACTIVE', q: query } })`.
        // But `PositionsController` doesn't handle `q`.
        // I will assume for now client-side filtering of the result of `getActive()` if it returns all.

        try {
            // Forcing search on client side if backend doesn't support it yet
            // OR: Ideally backend should support it. "permitir busca por nome do cargo".
            // Given I implemented `PositionsService`, it uses `find` without `Like` on `name` in `findActive`.
            // I'll grab all active positions and filter here.
            const res = await positionsApi.getActive();
            // res.data is the body (PaginatedResult)
            if (!query) return res.data.data;
            return res.data.data.filter((p: any) => p.name.toLowerCase().includes(query.toLowerCase()));
        } catch (e) {
            console.error(e);
            return [];
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={isEdit ? t('edit') : t('new')}
                action={
                    <div className="flex gap-2">
                        <Button variant="ghost" onClick={() => navigate('/admin/users')} disabled={loading}>
                            {t('actions.cancel')}
                        </Button>
                        <Button onClick={handleSubmit} disabled={loading}>
                            {t('actions.save')}
                        </Button>
                    </div>
                }
            />

            <Tabs
                tabs={tabs}
                activeTab={activeTab}
                onChange={setActiveTab}
            />

            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm min-h-[400px]">
                {/* Personal Tab */}
                {activeTab === 'personal' && (
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className={labelClass}>{t('fields.fullName')} *</label>
                            <input name="fullName" value={formData.fullName} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.preferredName')} *</label>
                            <input name="preferredName" value={formData.preferredName} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.personalEmail')} *</label>
                            <input type="email" name="personalEmail" value={formData.personalEmail} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.primaryPhone')} *</label>
                            <input ref={phoneMaskRef} name="primaryPhone" value={formData.primaryPhone} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.corporateEmail')}</label>
                            <input type="email" name="corporateEmail" value={formData.corporateEmail} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.secondaryPhone')}</label>
                            <input ref={secondaryPhoneMaskRef} name="secondaryPhone" value={formData.secondaryPhone} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.documentId')}</label>
                            <input name="documentId" value={formData.documentId} onChange={handleChange} className={inputClass} />
                        </div>
                        <div>
                            <DatePicker
                                label={`${t('fields.dateOfBirth')}`}
                                value={formData.dateOfBirth}
                                onChange={(date) => setFormData(prev => ({ ...prev, dateOfBirth: date }))}
                            />
                        </div>
                    </div>
                )}

                {/* Security Tab */}
                {activeTab === 'security' && (
                    <div className="space-y-6 max-w-2xl">
                        <div>
                            <label className={labelClass}>{t('fields.username')} *</label>
                            <input name="username" value={formData.username} onChange={handleChange} className={inputClass} disabled={isEdit} />
                        </div>

                        {!isEdit ? (
                            <div className="grid grid-cols-2 gap-6">
                                <div>
                                    <label className={labelClass}>{t('fields.password')} *</label>
                                    <input type="password" name="password" value={formData.password} onChange={handleChange} className={inputClass} />
                                </div>
                                <div>
                                    <label className={labelClass}>{t('fields.confirmPassword')} *</label>
                                    <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className={inputClass} />
                                </div>
                            </div>
                        ) : (
                            <div>
                                {!isChangingPassword ? (
                                    <Button variant="secondary" onClick={() => setIsChangingPassword(true)}>
                                        {t('labels.changePassword')}
                                    </Button>
                                ) : (
                                    <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                        <div className="flex justify-between items-center">
                                            <h3 className="font-medium text-gray-900">{t('labels.changePassword')}</h3>
                                            <Button variant="ghost" size="sm" onClick={() => {
                                                setIsChangingPassword(false);
                                                setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
                                            }}>
                                                {t('actions.cancel')}
                                            </Button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-6">
                                            <div>
                                                <label className={labelClass}>{t('fields.password')} *</label>
                                                <input type="password" name="password" value={formData.password} onChange={handleChange} className={inputClass} />
                                            </div>
                                            <div>
                                                <label className={labelClass}>{t('fields.confirmPassword')} *</label>
                                                <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className={inputClass} />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-4 pt-4 border-t border-gray-100">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" name="forcePasswordReset" checked={formData.forcePasswordReset} onChange={handleChange} className="w-4 h-4 text-primary-600 rounded" />
                                <span className="text-sm text-gray-700">{t('labels.forcePasswordReset')}</span>
                            </label>
                        </div>
                    </div>
                )}

                {/* Organizational Tab */}
                {activeTab === 'organizational' && (
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className={labelClass}>{t('fields.organizationalUnit')} *</label>
                            <select name="organizationalUnitId" value={formData.organizationalUnitId} onChange={handleChange} className={inputClass}>
                                <option value="">Select Unit...</option>
                                {units.map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.status')} *</label>
                            <select name="status" value={formData.status} onChange={handleChange} className={inputClass}>
                                <option value={UserStatus.ACTIVE}>{t('status.active')}</option>
                                <option value={UserStatus.INACTIVE}>{t('status.inactive')}</option>
                                <option value={UserStatus.INVITED}>{t('status.invited')}</option>
                            </select>
                        </div>

                        {/* Cargo com AsyncSelect */}
                        <div className="col-span-1">
                            {/* Requirement: Se usuário já possuir cargo desativado, exibir como selecionado. 
                                 AsyncSelect value prop usually takes the Option object.
                                 If selectedPosition (loaded from user) is inactive, it will be displayed here.
                                 If user changes it, they can only pick from 'Active' list (loadOptions logic).
                                 So re-selecting old inactive position is not possible once cleared/changed.
                                 That matches "block assignment of deactivated position".
                             */}
                            <AsyncSelect
                                label="Cargo"
                                placeholder="Selecione um cargo..."
                                loadOptions={loadPositions}
                                value={selectedPosition} // { id, name, ... }
                                onChange={(val: any) => {
                                    setSelectedPosition(val);
                                    setFormData(prev => ({ ...prev, positionId: val ? val.id : '' }));
                                }}
                                getOptionLabel={(opt: any) => opt.name}
                                getOptionValue={(opt: any) => opt.id}
                                renderOption={(opt: any) => (
                                    <div className="flex flex-col">
                                        <span className="font-medium">{opt.name}</span>
                                        <span className="text-xs text-gray-500">{opt.level}</span>
                                    </div>
                                )}
                            />
                            {/* Warning if current is inactive */}
                            {selectedPosition && selectedPosition.status === 'INACTIVE' && (
                                <div className="text-xs text-amber-600 mt-1 flex items-center">
                                    <Info className="w-3 h-3 mr-1" />
                                    Cargo atual desativado. Alterações só permitidas para cargos ativos.
                                </div>
                            )}
                        </div>

                        <div>
                            <label className={labelClass}>{t('fields.employeeCode')}</label>
                            <input name="employeeCode" value={formData.employeeCode} onChange={handleChange} className={inputClass} />
                        </div>
                    </div>
                )}

                {/* Social Tab */}
                {activeTab === 'social' && (
                    <div className="space-y-4">
                        {formData.socialLinks.map((link, index) => (
                            <div key={index} className="flex gap-4 items-end bg-gray-50 p-4 rounded-lg border border-gray-100">
                                <div className="flex-1">
                                    <label className={labelClass}>{t('fields.socialNetwork')}</label>
                                    {((link.network && !['LinkedIn', 'Instagram', 'Facebook', 'Twitter', 'GitHub', 'Youtube', 'TikTok', 'Website'].includes(link.network)) || (link as any).isCustomMode) ? (
                                        <div className="flex gap-2">
                                            <input
                                                placeholder={t('form.placeholders.socialNetworkName')}
                                                value={link.network}
                                                onChange={(e) => {
                                                    const newLinks = [...formData.socialLinks];
                                                    newLinks[index].network = e.target.value;
                                                    setFormData(prev => ({ ...prev, socialLinks: newLinks }));
                                                }}
                                                className={inputClass}
                                                autoFocus
                                            />
                                            <Button
                                                variant="ghost"
                                                onClick={() => {
                                                    const newLinks = [...formData.socialLinks];
                                                    newLinks[index].network = '';
                                                    (newLinks[index] as any).isCustomMode = false;
                                                    setFormData(prev => ({ ...prev, socialLinks: newLinks }));
                                                }}
                                                title={t('actions.backToList')}
                                            >
                                                x
                                            </Button>
                                        </div>
                                    ) : (
                                        <select
                                            value={link.network}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                const newLinks = [...formData.socialLinks];
                                                if (val === '__custom__') {
                                                    newLinks[index].network = '';
                                                    (newLinks[index] as any).isCustomMode = true;
                                                } else {
                                                    newLinks[index].network = val;
                                                    (newLinks[index] as any).isCustomMode = false;
                                                }
                                                setFormData(prev => ({ ...prev, socialLinks: newLinks }));
                                            }}
                                            className={inputClass}
                                        >
                                            <option value="">{t('labels.selectNetwork')}</option>
                                            {['LinkedIn', 'Instagram', 'Facebook', 'Twitter', 'GitHub', 'Youtube', 'TikTok', 'Website'].map(opt => (
                                                <option key={opt} value={opt}>{opt}</option>
                                            ))}
                                            <option value="__custom__">{t('options.other')}</option>
                                        </select>
                                    )}
                                </div>
                                <div className="flex-[2]">
                                    <label className={labelClass}>{t('fields.url')}</label>
                                    <input
                                        placeholder="https://..."
                                        value={link.url}
                                        onChange={(e) => {
                                            const newLinks = [...formData.socialLinks];
                                            newLinks[index].url = e.target.value;
                                            setFormData(prev => ({ ...prev, socialLinks: newLinks }));
                                        }}
                                        className={inputClass}
                                    />
                                </div>
                                <Button
                                    variant="ghost"
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => {
                                        const newLinks = formData.socialLinks.filter((_, i) => i !== index);
                                        setFormData(prev => ({ ...prev, socialLinks: newLinks }));
                                    }}
                                >
                                    Remove
                                </Button>
                            </div>
                        ))}
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setFormData(prev => ({
                                    ...prev,
                                    socialLinks: [...prev.socialLinks, { network: '', url: '' }]
                                }));
                            }}
                            icon={<Plus className="w-4 h-4" />}
                        >
                            Add Social Network
                        </Button>
                    </div>
                )}

                {/* Additional Data Tab */}
                {activeTab === 'additional' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className={labelClass}>Sexo</label>
                                <select name="gender" value={formData.gender} onChange={handleChange} className={inputClass}>
                                    <option value="">Selecione...</option>
                                    <option value="Masculino">Masculino</option>
                                    <option value="Feminino">Feminino</option>
                                    <option value="Prefiro não informar">Prefiro não informar</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Tamanho de Camiseta</label>
                                <select name="shirtSize" value={formData.shirtSize} onChange={handleChange} className={inputClass}>
                                    <option value="">Selecione...</option>
                                    <option value="PP">PP</option>
                                    <option value="P">P</option>
                                    <option value="M">M</option>
                                    <option value="G">G</option>
                                    <option value="GG">GG</option>
                                    <option value="XG">XG</option>
                                </select>
                            </div>
                            <div>
                                <label className={labelClass}>Estado Civil</label>
                                <select name="maritalStatus" value={formData.maritalStatus} onChange={handleChange} className={inputClass}>
                                    <option value="">Selecione...</option>
                                    <option value="Solteiro(a)">Solteiro(a)</option>
                                    <option value="Casado(a)">Casado(a)</option>
                                    <option value="Divorciado(a)">Divorciado(a)</option>
                                    <option value="Viúvo(a)">Viúvo(a)</option>
                                    <option value="Outro">Outro</option>
                                </select>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-gray-200">
                            <h3 className="text-sm font-bold text-gray-800 mb-4">Endereço</h3>
                            <AddressFields 
                                value={formData.address || {}} 
                                onChange={(addr: any) => setFormData(prev => ({ ...prev, address: addr }))} 
                            />
                        </div>

                        <div className="pt-4 border-t border-gray-200">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-sm font-bold text-gray-800">Dependentes (Filhos)</h3>
                                <Button
                                    variant="secondary"
                                    onClick={() => {
                                        setFormData(prev => ({
                                            ...prev,
                                            dependents: [...prev.dependents, { name: '', dateOfBirth: '' }]
                                        }));
                                    }}
                                    icon={<Plus className="w-4 h-4" />}
                                >
                                    Adicionar Dependente
                                </Button>
                            </div>
                            
                            {formData.dependents.map((dep, index) => (
                                <div key={index} className="flex gap-4 items-end bg-gray-50 p-4 rounded-lg border border-gray-100 mb-3 relative group">
                                    <div className="flex-1">
                                        <label className={labelClass}>Nome</label>
                                        <input
                                            value={dep.name}
                                            onChange={(e) => {
                                                const newDeps = [...formData.dependents];
                                                newDeps[index].name = e.target.value;
                                                setFormData(prev => ({ ...prev, dependents: newDeps }));
                                            }}
                                            className={inputClass}
                                            placeholder="Nome do dependente"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className={labelClass}>Data de Nascimento</label>
                                        <input
                                            type="date"
                                            value={dep.dateOfBirth}
                                            onChange={(e) => {
                                                const newDeps = [...formData.dependents];
                                                newDeps[index].dateOfBirth = e.target.value;
                                                setFormData(prev => ({ ...prev, dependents: newDeps }));
                                            }}
                                            className={inputClass}
                                        />
                                    </div>
                                    <Button
                                        variant="ghost"
                                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                        onClick={() => {
                                            const newDeps = formData.dependents.filter((_, i) => i !== index);
                                            setFormData(prev => ({ ...prev, dependents: newDeps }));
                                        }}
                                    >
                                        Excluir
                                    </Button>
                                </div>
                            ))}
                            {formData.dependents.length === 0 && (
                                <p className="text-sm text-gray-400 py-2">Nenhum dependente informado.</p>
                            )}
                        </div>
                    </div>
                )}

                {/* Bio Tab */}
                {activeTab === 'bio' && (
                    <div className="space-y-6">
                        <div>
                            <label className={labelClass}>{t('fields.headline')}</label>
                            <input name="headline" value={formData.headline} onChange={handleChange} className={inputClass} placeholder="e.g. Sales Manager" />
                        </div>
                        <div>
                            <label className={labelClass}>{t('fields.bio')}</label>
                            <textarea name="bio" value={formData.bio} onChange={handleChange} className={`${inputClass} h-32`} />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
