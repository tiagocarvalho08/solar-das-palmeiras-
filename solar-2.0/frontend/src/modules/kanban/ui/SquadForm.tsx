import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Save, ArrowLeft } from 'lucide-react';
import { Input, TextArea, Button, PageHeader, useToast } from '../../../core/ui';
import { kanbanApi, type CreateSquadDto } from '../api/kanbanApi';
import { extractErrorMessage } from '../../../core/utils/error';

export const SquadForm = () => {
    const { t } = useTranslation(['kanban', 'common']);
    const navigate = useNavigate();
    const { success, error: showError } = useToast();
    const { id } = useParams();
    const isEditing = !!id;

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState<CreateSquadDto>({
        name: '',
        objective: '',
    });

    useEffect(() => {
        if (isEditing) {
            fetchSquad();
        }
    }, [id]);

    const fetchSquad = async () => {
        try {
            setLoading(true);
            const squad = await kanbanApi.getSquadById(id!);
            setFormData({
                name: squad.name,
                objective: squad.objective || '',
            });
        } catch (err) {
            showError(extractErrorMessage(err, t));
            navigate('/kanban/squads');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            showError(t('kanban:squad.nameRequired'));
            return;
        }

        try {
            setSaving(true);
            if (isEditing) {
                await kanbanApi.updateSquad(id!, formData);
                success(t('kanban:squad.updateSuccess'));
            } else {
                await kanbanApi.createSquad(formData);
                success(t('kanban:squad.createSuccess'));
            }
            navigate('/kanban/squads');
        } catch (err) {
            showError(extractErrorMessage(err, t));
        } finally {
            setSaving(false);
        }
    };

    const handleChange = (field: keyof CreateSquadDto, value: string) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    if (loading) {
        return <div className="p-6">{t('common:loading')}</div>;
    }

    return (
        <div className="p-6">
            <PageHeader
                title={isEditing ? t('kanban:squad.edit') : t('kanban:squad.new')}
                action={
                    <Button variant="secondary" onClick={() => navigate('/kanban/squads')}>
                        <ArrowLeft size={16} className="mr-2" />
                        {t('common:back')}
                    </Button>
                }
            />

            <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
                <Input
                    label={t('kanban:squad.name')}
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    required
                    placeholder={t('kanban:squad.namePlaceholder')}
                />

                <TextArea
                    label={t('kanban:squad.objective')}
                    value={formData.objective || ''}
                    onChange={(e) => handleChange('objective', e.target.value)}
                    placeholder={t('kanban:squad.objectivePlaceholder')}
                    rows={4}
                />

                <div className="flex gap-4">
                    <Button type="submit" disabled={saving}>
                        <Save size={16} className="mr-2" />
                        {saving ? t('common:saving') : t('common:save')}
                    </Button>
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={() => navigate('/kanban/squads')}
                    >
                        {t('common:cancel')}
                    </Button>
                </div>
            </form>
        </div>
    );
};
