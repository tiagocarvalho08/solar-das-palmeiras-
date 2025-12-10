import React, { useState, useEffect } from 'react';
import { useTheme } from '../../../core/theme/ThemeContext';
import { Button, Input, Section, IconSelector, PageHeader, Select } from '../../../core/ui';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Plus, Trash2 } from 'lucide-react';
import type { MenuItem } from '../../../core/theme/ThemeContext';

export const SettingsPage: React.FC = () => {
    const { settings, updateSettings } = useTheme();

    const [formData, setFormData] = useState({
        title: settings.title,
        logoUrl: settings.logoUrl || '',
        primaryColor: settings.primaryColor,
        tertiaryColor: settings.tertiaryColor || '#10b981',
        inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
        mainTextColor: settings.mainTextColor || '#111827',
        secondaryTextColor: settings.secondaryTextColor || '#6b7280',
        titleFontFamily: settings.titleFontFamily || 'Inter',
        titleFontSize: settings.titleFontSize || '1.5rem',
        subtitleFontFamily: settings.subtitleFontFamily || 'Inter',
        subtitleFontSize: settings.subtitleFontSize || '1rem',
        generalFontFamily: settings.generalFontFamily || 'Inter',
        generalFontSize: settings.generalFontSize || '0.875rem',
    });

    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

    useEffect(() => {
        setFormData({
            title: settings.title,
            logoUrl: settings.logoUrl || '',
            primaryColor: settings.primaryColor,
            tertiaryColor: settings.tertiaryColor || '#10b981',
            inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
            mainTextColor: settings.mainTextColor || '#111827',
            secondaryTextColor: settings.secondaryTextColor || '#6b7280',
            titleFontFamily: settings.titleFontFamily || 'Inter',
            titleFontSize: settings.titleFontSize || '1.5rem',
            subtitleFontFamily: settings.subtitleFontFamily || 'Inter',
            subtitleFontSize: settings.subtitleFontSize || '1rem',
            generalFontFamily: settings.generalFontFamily || 'Inter',
            generalFontSize: settings.generalFontSize || '0.875rem',
        });
        if (settings.menuItems) {
            setMenuItems(settings.menuItems);
        }
    }, [settings]);

    const handleSave = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        await updateSettings({
            ...formData,
            menuItems
        });
        alert('Settings saved!');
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
            header: 'Label',
            cell: (item) => {
                const idx = menuItems.indexOf(item);
                return (
                    <Input
                        value={item.label}
                        onChange={e => updateMenuItem(idx, 'label', e.target.value)}
                    />
                );
            }
        },
        {
            header: 'Path',
            cell: (item) => {
                const idx = menuItems.indexOf(item);
                return (
                    <Input
                        value={item.path}
                        onChange={e => updateMenuItem(idx, 'path', e.target.value)}
                    />
                );
            }
        },
        {
            header: 'Icon',
            cell: (item) => {
                const idx = menuItems.indexOf(item);
                return (
                    <IconSelector
                        value={item.icon}
                        onChange={val => updateMenuItem(idx, 'icon', val)}
                    />
                );
            }
        },
        {
            header: 'Order',
            cell: (item) => {
                const idx = menuItems.indexOf(item);
                return (
                    <Input
                        type="number"
                        value={item.order || 0}
                        onChange={e => updateMenuItem(idx, 'order', parseInt(e.target.value))}
                        className="w-20"
                    />
                );
            }
        },
        {
            header: 'Action',
            className: 'text-right',
            cell: (item) => {
                const idx = menuItems.indexOf(item);
                return (
                    <button
                        type="button"
                        className="text-red-500 hover:text-red-700 transition-colors"
                        onClick={() => removeMenuItem(idx)}
                        title="Remove Item"
                    >
                        <Trash2 size={18} />
                    </button>
                );
            }
        }
    ];

    const ColorInput = ({ label, value, onChange }: { label: string, value: string, onChange: (val: string) => void }) => (
        <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
            <div className="flex gap-2">
                <input
                    type="color"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    className="h-10 w-12 p-1 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer bg-white dark:bg-gray-700"
                />
                <Input
                    className="uppercase"
                    value={value}
                    onChange={e => onChange(e.target.value)}
                />
            </div>
        </div>
    );

    const FONT_OPTIONS = [
        { value: 'Inter', label: 'Inter' },
        { value: 'Roboto', label: 'Roboto' },
        { value: 'Open Sans', label: 'Open Sans' },
        { value: 'serif', label: 'Serif' },
        { value: 'monospace', label: 'Monospace' },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            <PageHeader title="Platform Customization" subtitle="Manage branding, colors, and typography" />

            <form onSubmit={handleSave} className="space-y-6">

                {/* Branding */}
                <Section title="Brand Identity">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            label="Platform Title"
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                        />
                        <Input
                            label="Logo URL"
                            value={formData.logoUrl}
                            onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                            placeholder="https://example.com/logo.png"
                        />
                    </div>
                </Section>

                {/* Colors */}
                <Section title="Colors">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <ColorInput label="Primary Color" value={formData.primaryColor} onChange={v => setFormData({ ...formData, primaryColor: v })} />
                        <ColorInput label="Tertiary Color" value={formData.tertiaryColor} onChange={v => setFormData({ ...formData, tertiaryColor: v })} />
                        <ColorInput label="Input Background" value={formData.inputBackgroundColor} onChange={v => setFormData({ ...formData, inputBackgroundColor: v })} />
                    </div>
                </Section>

                {/* Typography */}
                <Section title="Typography">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Select
                            label="General Font Family"
                            options={FONT_OPTIONS}
                            value={formData.generalFontFamily}
                            onChange={e => setFormData({ ...formData, generalFontFamily: e.target.value })}
                        />
                        <Input
                            label="General Font Size"
                            value={formData.generalFontSize}
                            onChange={e => setFormData({ ...formData, generalFontSize: e.target.value })}
                            placeholder="e.g. 0.875rem or 14px"
                        />

                        <Select
                            label="Title Font Family"
                            options={FONT_OPTIONS}
                            value={formData.titleFontFamily}
                            onChange={e => setFormData({ ...formData, titleFontFamily: e.target.value })}
                        />
                        <Input
                            label="Title Font Size"
                            value={formData.titleFontSize}
                            onChange={e => setFormData({ ...formData, titleFontSize: e.target.value })}
                            placeholder="e.g. 1.5rem"
                        />

                        <Select
                            label="Subtitle Font Family"
                            options={FONT_OPTIONS}
                            value={formData.subtitleFontFamily}
                            onChange={e => setFormData({ ...formData, subtitleFontFamily: e.target.value })}
                        />
                        <Input
                            label="Subtitle Font Size"
                            value={formData.subtitleFontSize}
                            onChange={e => setFormData({ ...formData, subtitleFontSize: e.target.value })}
                            placeholder="e.g. 1rem"
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <h3 className="col-span-full font-medium text-gray-900 border-b border-gray-100 pb-2">Text Colors</h3>
                        <ColorInput label="Main Text" value={formData.mainTextColor} onChange={v => setFormData({ ...formData, mainTextColor: v })} />
                        <ColorInput label="Secondary Text" value={formData.secondaryTextColor} onChange={v => setFormData({ ...formData, secondaryTextColor: v })} />
                    </div>
                </Section>

                {/* Menu Tables */}
                <Section
                    title="Menu Items"
                    action={
                        <Button type="button" onClick={addMenuItem} icon={<Plus size={16} />} variant="secondary" className="bg-white/20 text-white hover:bg-white/30 border-none">
                            Add Item
                        </Button>
                    }
                >
                    <DataTable
                        data={menuItems}
                        columns={columns}
                        keyExtractor={(item, idx) => item.id || idx}
                        emptyMessage="No menu items configured."
                    />
                </Section>

                <div className="flex justify-end pt-4">
                    <Button type="submit">
                        Save Changes
                    </Button>
                </div>
            </form>
        </div>
    );
};

