import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../../core/ui/PageHeader';
import { Button } from '../../../core/ui/Button';
import { Input } from '../../../core/ui/Input';
import { TextArea } from '../../../core/ui/TextArea';
import { Select } from '../../../core/ui/Select';
import { ColorPicker } from '../../../core/ui/ColorPicker';
import { FontSelector } from '../../../core/ui/FontSelector';
import { useToast } from '../../../core/ui/toast';
import { blogApi } from '../api/blogApi';
import type { BlogSetting } from '../api/blogApi';
import { extractErrorMessage } from '../../../core/utils/error';
import { Card } from '../../../core/ui/Card';
import { Section } from '../../../core/ui/Section';

import { useNavigate } from 'react-router-dom';

export const BlogSettingsPage: React.FC = () => {
    const { t } = useTranslation('blog');
    const navigate = useNavigate();
    const { addToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<Partial<BlogSetting>>({});

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        setLoading(true);
        try {
            const res = await blogApi.getSettings();
            setSettings(res.data);
        } catch (err) {
            addToast({ type: 'error', message: t('errors.loadSettings', 'Erro ao carregar configurações') });
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await blogApi.updateSettings(settings);
            addToast({ type: 'success', message: t('messages.settingsUpdated', 'Configurações atualizadas') });
            navigate('/admin/blog');
        } catch (err: any) {
            addToast({ type: 'error', message: extractErrorMessage(err, t) });
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-10 text-center text-gray-500">Carregando...</div>;

    return (
        <div className="p-6 space-y-6 max-w-5xl mx-auto">
            <PageHeader
                title={t('settings.title', 'Configurações do Blog')}
                subtitle={t('settings.subtitle', 'Personalize a aparência e conteúdo fixo do seu blog público')}
                action={
                    <Button onClick={handleSave} loading={saving}>
                        {t('actions.save', 'Salvar Alterações')}
                    </Button>
                }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Conteúdo Fixo */}
                <Card title={t('settings.content', 'Conteúdo e Identidade')} className="p-4 space-y-4">
                    <Input
                        label={t('fields.blogTitle', 'Título do Blog')}
                        value={settings.title || ''}
                        onChange={(e) => setSettings({ ...settings, title: e.target.value })}
                    />
                    <TextArea
                        label={t('fields.blogSubtitle', 'Subtítulo (Hero)')}
                        value={settings.subtitle || ''}
                        onChange={(e) => setSettings({ ...settings, subtitle: e.target.value })}
                        rows={3}
                    />
                    <TextArea
                        label={t('fields.footerText', 'Texto do Rodapé')}
                        value={settings.footerText || ''}
                        onChange={(e) => setSettings({ ...settings, footerText: e.target.value })}
                        rows={2}
                    />
                    <Select
                        label={t('fields.layout', 'Layout da Home')}
                        value={settings.layout || 'simple'}
                        options={[
                            { label: 'Simples (Grid)', value: 'simple' },
                            { label: 'Menu Lateral (Premium)', value: 'left-menu' }
                        ]}
                        onChange={(e) => setSettings({ ...settings, layout: e.target.value })}
                    />
                </Card>

                {/* Cores de Fundo */}
                <Card title={t('settings.colors', 'Cores de Fundo')} className="p-4 space-y-6">
                    <ColorPicker
                        label={t('fields.bgColor', 'Cor de Fundo Geral')}
                        value={settings.bgColor || '#f9fafb'}
                        onChange={(color) => setSettings({ ...settings, bgColor: color })}
                    />
                    <ColorPicker
                        label={t('fields.heroBgColor', 'Cor de Fundo da Hero')}
                        value={settings.heroBgColor || '#ffffff'}
                        onChange={(color) => setSettings({ ...settings, heroBgColor: color })}
                    />
                    <ColorPicker
                        label={t('fields.footerBgColor', 'Cor de Fundo do Rodapé')}
                        value={settings.footerBgColor || '#ffffff'}
                        onChange={(color) => setSettings({ ...settings, footerBgColor: color })}
                    />
                    <ColorPicker
                        label={t('fields.menuBgColor', 'Cor de Fundo do Menu (Lateral/Mobile)')}
                        value={settings.menuBgColor || '#ffffff'}
                        onChange={(color) => setSettings({ ...settings, menuBgColor: color })}
                    />
                </Card>
            </div>

            {/* Tipografia */}
            <Section title={t('settings.typography', 'Tipografia Avançada')}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card title="H1 (Título Principal)" className="p-4 space-y-4">
                        <Input
                            label="Tamanho (px/rem)"
                            value={settings.h1Size || ''}
                            onChange={(e) => setSettings({ ...settings, h1Size: e.target.value })}
                        />
                        <FontSelector
                            value={settings.h1Font || 'Inter'}
                            onChange={(font) => setSettings({ ...settings, h1Font: font })}
                        />
                        <ColorPicker
                            label="Cor"
                            value={settings.h1Color || '#111827'}
                            onChange={(color) => setSettings({ ...settings, h1Color: color })}
                        />
                    </Card>

                    <Card title="H2 (Seções)" className="p-4 space-y-4">
                        <Input
                            label="Tamanho (px/rem)"
                            value={settings.h2Size || ''}
                            onChange={(e) => setSettings({ ...settings, h2Size: e.target.value })}
                        />
                        <FontSelector
                            value={settings.h2Font || 'Inter'}
                            onChange={(font) => setSettings({ ...settings, h2Font: font })}
                        />
                        <ColorPicker
                            label="Cor"
                            value={settings.h2Color || '#1f2937'}
                            onChange={(color) => setSettings({ ...settings, h2Color: color })}
                        />
                    </Card>

                    <Card title="H3 (Cards)" className="p-4 space-y-4">
                        <Input
                            label="Tamanho (px/rem)"
                            value={settings.h3Size || ''}
                            onChange={(e) => setSettings({ ...settings, h3Size: e.target.value })}
                        />
                        <FontSelector
                            value={settings.h3Font || 'Inter'}
                            onChange={(font) => setSettings({ ...settings, h3Font: font })}
                        />
                        <ColorPicker
                            label="Cor"
                            value={settings.h3Color || '#374151'}
                            onChange={(color) => setSettings({ ...settings, h3Color: color })}
                        />
                    </Card>

                    <Card title="Texto Normal (Body)" className="p-4 space-y-4">
                        <Input
                            label="Tamanho (px/rem)"
                            value={settings.textSize || ''}
                            onChange={(e) => setSettings({ ...settings, textSize: e.target.value })}
                        />
                        <FontSelector
                            value={settings.textFont || 'Inter'}
                            onChange={(font) => setSettings({ ...settings, textFont: font })}
                        />
                        <ColorPicker
                            label="Cor"
                            value={settings.textColor || '#4b5563'}
                            onChange={(color) => setSettings({ ...settings, textColor: color })}
                        />
                    </Card>
                </div>
            </Section>
        </div>
    );
};
