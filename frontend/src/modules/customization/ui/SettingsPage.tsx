import React, { useState, useEffect } from 'react';
import { useTheme } from '../../../core/theme/ThemeContext';
import { Button, Input, Section, IconSelector, PageHeader, Select, ColorPicker } from '../../../core/ui';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Plus, Trash2 } from 'lucide-react';
import type { MenuItem } from '../../../core/theme/ThemeContext';
import { useTranslation } from 'react-i18next';
import { useUI } from '../../../core/contexts/UIContext';

export const SettingsPage: React.FC = () => {
    const { t } = useTranslation(['common', 'customization']);
    const { alert } = useUI();
    const { settings, updateSettings } = useTheme();

    const [formData, setFormData] = useState({
        title: settings.title,
        logoUrl: settings.logoUrl || '',
        primaryColor: settings.primaryColor,
        tertiaryColor: settings.tertiaryColor || '#10b981',
        inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
        secondaryColor: settings.secondaryColor || '#ffffff',
        mainTextColor: settings.mainTextColor || '#111827',
        secondaryTextColor: settings.secondaryTextColor || '#6b7280',
        titleFontFamily: settings.titleFontFamily || 'Inter',
        titleFontSize: settings.titleFontSize || '1.5rem',
        subtitleFontFamily: settings.subtitleFontFamily || 'Inter',
        subtitleFontSize: settings.subtitleFontSize || '1rem',
        generalFontFamily: settings.generalFontFamily || 'Inter',
        generalFontSize: settings.generalFontSize || '0.875rem',
        backgroundColor: settings.backgroundColor || '#1f2937',
        sectionTextColor: settings.sectionTextColor || '#ffffff',
        sectionHeaderColor: settings.sectionHeaderColor || '#2563eb',
        imagesDirectory: settings.imagesDirectory || '',
        loginPageVersion: settings.loginPageVersion || 'V1',
    });

    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

    useEffect(() => {
        setFormData({
            title: settings.title,
            logoUrl: settings.logoUrl || '',
            primaryColor: settings.primaryColor,
            tertiaryColor: settings.tertiaryColor || '#10b981',
            inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
            secondaryColor: settings.secondaryColor || '#ffffff',
            mainTextColor: settings.mainTextColor || '#111827',
            secondaryTextColor: settings.secondaryTextColor || '#6b7280',
            titleFontFamily: settings.titleFontFamily || 'Inter',
            titleFontSize: settings.titleFontSize || '1.5rem',
            subtitleFontFamily: settings.subtitleFontFamily || 'Inter',
            subtitleFontSize: settings.subtitleFontSize || '1rem',
            generalFontFamily: settings.generalFontFamily || 'Inter',
            generalFontSize: settings.generalFontSize || '0.875rem',
            backgroundColor: settings.backgroundColor || '#1f2937',
            sectionTextColor: settings.sectionTextColor || '#ffffff',
            sectionHeaderColor: settings.sectionHeaderColor || '#2563eb',
            imagesDirectory: settings.imagesDirectory || '',
            loginPageVersion: settings.loginPageVersion || 'V1',
        });
        if (settings.menuItems) {
            setMenuItems(settings.menuItems);
        }
    }, [settings]);

    const handleSave = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        try {
            await updateSettings({
                ...formData,
                menuItems
            });
            await alert({
                title: t('common:success', 'Success'),
                message: t('messages.settingsSaved', 'Settings saved successfully!'),
            });
        } catch (error) {
            console.error('Error saving settings:', error);
            await alert({
                title: t('common:error', 'Error'),
                message: t('messages.settingsSaveError', 'Failed to save settings. Please try again.'),
            });
        }
    };

    const addMenuItem = () => {
        setMenuItems([...menuItems, { label: 'New Item', path: '/path', icon: 'Circle', order: menuItems.length }]);
    };

    const updateMenuItem = (index: number, field: keyof MenuItem, value: any) => {
        const updated = [...menuItems];
        updated[index] = { ...updated[index], [field]: value };
        setMenuItems(updated);
    };

    const removeMenuItem = (index: number) => {
        setMenuItems(menuItems.filter((_, i) => i !== index));
    };

    const columns: ColumnDef<MenuItem>[] = [
        {
            header: t('customization:label'),
            cell: (item, index) => (
                <Input
                    value={item.label}
                    onChange={e => updateMenuItem(index, 'label', e.target.value)}
                />
            )
        },
        {
            header: t('customization:path'),
            cell: (item, index) => (
                <Input
                    value={item.path}
                    onChange={e => updateMenuItem(index, 'path', e.target.value)}
                />
            )
        },
        {
            header: t('customization:icon'),
            cell: (item, index) => (
                <IconSelector
                    value={item.icon}
                    onChange={val => updateMenuItem(index, 'icon', val)}
                />
            )
        },
        {
            header: t('customization:order'),
            cell: (item, index) => (
                <Input
                    type="number"
                    value={item.order || 0}
                    onChange={e => updateMenuItem(index, 'order', parseInt(e.target.value))}
                    className="w-20"
                />
            )
        },
        {
            header: t('customization:action'),
            className: 'text-right',
            cell: (_, index) => (
                <button
                    type="button"
                    className="text-red-500 hover:text-red-700 transition-colors"
                    onClick={() => removeMenuItem(index)}
                    title={t('common:remove')}
                >
                    <Trash2 size={18} />
                </button>
            )
        }
    ];

    const FONT_OPTIONS = [
        { value: 'Inter', label: 'Inter' },
        { value: 'Roboto', label: 'Roboto' },
        { value: 'Open Sans', label: 'Open Sans' },
        { value: 'serif', label: 'Serif' },
        { value: 'monospace', label: 'Monospace' },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            <PageHeader title={t('customization:pageTitle')} subtitle={t('customization:pageSubtitle')} />

            <form onSubmit={handleSave} className="space-y-6">

                {/* Branding */}
                <Section title={t('common:brandIdentity')}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            label={t('common:platformTitle')}
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                        />
                        <Input
                            label={t('common:logoUrl')}
                            value={formData.logoUrl}
                            onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                            placeholder="https://example.com/"
                        />
                    </div>
                </Section>

                {/* Colors */}
                <Section title={t('common:colors')}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ColorPicker label={t('common:primaryColor')} value={formData.primaryColor} onChange={v => setFormData({ ...formData, primaryColor: v })} />
                        <ColorPicker label={t('common:tertiaryColor')} value={formData.tertiaryColor} onChange={v => setFormData({ ...formData, tertiaryColor: v })} />
                        <ColorPicker label={t('common:inputBackground')} value={formData.inputBackgroundColor} onChange={v => setFormData({ ...formData, inputBackgroundColor: v })} />
                        <ColorPicker label={t('common:secondaryColor', { defaultValue: 'Secondary Color' })} value={formData.secondaryColor} onChange={v => setFormData({ ...formData, secondaryColor: v })} />
                        <ColorPicker label={t('common:backgroundColor')} value={formData.backgroundColor} onChange={v => setFormData({ ...formData, backgroundColor: v })} />
                        <ColorPicker label={t('common:sectionTextColor')} value={formData.sectionTextColor} onChange={v => setFormData({ ...formData, sectionTextColor: v })} />
                        <ColorPicker label={t('common:sectionHeaderColor')} value={formData.sectionHeaderColor} onChange={v => setFormData({ ...formData, sectionHeaderColor: v })} />
                    </div>
                </Section>

                {/* Typography */}
                <Section title={t('common:typography')}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Select
                            label={t('common:generalFont')}
                            options={FONT_OPTIONS}
                            value={formData.generalFontFamily}
                            onChange={e => setFormData({ ...formData, generalFontFamily: e.target.value })}
                        />
                        <Input
                            label="General Size" // TODO: Add to common
                            value={formData.generalFontSize}
                            onChange={e => setFormData({ ...formData, generalFontSize: e.target.value })}
                            placeholder="e.g. 0.875rem or 14px"
                        />

                        <Select
                            label={t('common:titleFont')}
                            options={FONT_OPTIONS}
                            value={formData.titleFontFamily}
                            onChange={e => setFormData({ ...formData, titleFontFamily: e.target.value })}
                        />
                        <Input
                            label="Title Size" // TODO: Add to common
                            value={formData.titleFontSize}
                            onChange={e => setFormData({ ...formData, titleFontSize: e.target.value })}
                            placeholder="e.g. 1.5rem"
                        />

                        <Select
                            label={t('common:subtitleFont')}
                            options={FONT_OPTIONS}
                            value={formData.subtitleFontFamily}
                            onChange={e => setFormData({ ...formData, subtitleFontFamily: e.target.value })}
                        />
                        <Input
                            label="Subtitle Size" // TODO: Add to common
                            value={formData.subtitleFontSize}
                            onChange={e => setFormData({ ...formData, subtitleFontSize: e.target.value })}
                            placeholder="e.g. 1rem"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <h3 className="col-span-full font-medium text-gray-900 border-b border-gray-100 pb-2">{t('common:textColors')}</h3>
                        <ColorPicker label={t('common:mainText')} value={formData.mainTextColor} onChange={v => setFormData({ ...formData, mainTextColor: v })} />
                        <ColorPicker label={t('common:secondaryText')} value={formData.secondaryTextColor} onChange={v => setFormData({ ...formData, secondaryTextColor: v })} />
                    </div>
                </Section>

                {/* Menu Tables */}
                <Section
                    title={t('customization:menuItems')}
                    action={
                        <Button type="button" onClick={addMenuItem} icon={<Plus size={16} />} variant="secondary" className="bg-white/20 text-white hover:bg-white/30 border-none">
                            {t('customization:addMenuItem')}
                        </Button>
                    }
                >
                    <DataTable
                        data={menuItems}
                        columns={columns}
                        keyExtractor={(item, idx) => item.id || idx}
                        emptyMessage="No menu items defined"
                    />
                </Section>

                <Section title="Páginas e Assets">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Select
                            label="Versão da Página de Login"
                            options={[
                                { value: 'V1', label: 'Versão 1 (Padrão)' },
                                { value: 'V2', label: 'Versão 2 (Split Screen)' },
                            ]}
                            value={formData.loginPageVersion}
                            onChange={e => setFormData({ ...formData, loginPageVersion: e.target.value })}
                        />
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Diretório Padrão de Imagens</label>
                            <Input
                                value={formData.imagesDirectory}
                                onChange={(e) => setFormData({ ...formData, imagesDirectory: e.target.value })}
                                placeholder="Ex: bravo"
                            />
                            <p className="text-xs text-muted-foreground">
                                Define a pasta dentro de /public onde estão os assets (logo.png, fundo-login.png). Use \ para a raiz.
                            </p>
                        </div>
                    </div>
                </Section>

                <div className="flex justify-end pt-4">
                    <Button type="submit">
                        {t('common:save')}
                    </Button>
                </div>
            </form>
        </div>
    );
};

