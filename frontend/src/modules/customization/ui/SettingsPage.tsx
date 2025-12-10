import React, { useState, useEffect } from 'react';
import { useTheme } from '../../../core/theme/ThemeContext';
import { Button, Input } from '../../../core/ui';
import { DataTable } from '../../../core/ui/DataTable';
import type { ColumnDef } from '../../../core/ui/DataTable';
import { Plus, Trash2 } from 'lucide-react';
import type { MenuItem } from '../../../core/theme/ThemeContext';

export const SettingsPage: React.FC = () => {
    const { settings, updateSettings } = useTheme();

    const [formData, setFormData] = useState({
        title: settings.title,
        primaryColor: settings.primaryColor,
        inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
        logoUrl: settings.logoUrl || '',
    });

    const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

    useEffect(() => {
        // Sync state when settings load
        setFormData({
            title: settings.title,
            primaryColor: settings.primaryColor,
            inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
            logoUrl: settings.logoUrl || '',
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
                    <Input
                        value={item.icon}
                        onChange={e => updateMenuItem(idx, 'icon', e.target.value)}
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

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6">
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Platform Customization</h1>

            <form onSubmit={handleSave} className="space-y-6">
                {/* General Settings */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100 border-b dark:border-gray-700 pb-2">General</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            label="Platform Title"
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                        />

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Primary Color</label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    value={formData.primaryColor}
                                    onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                                    className="h-10 w-12 p-1 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer bg-white dark:bg-gray-700"
                                />
                                <Input
                                    className="uppercase"
                                    value={formData.primaryColor}
                                    onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Input Background Color</label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    value={formData.inputBackgroundColor}
                                    onChange={e => setFormData({ ...formData, inputBackgroundColor: e.target.value })}
                                    className="h-10 w-12 p-1 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer bg-white dark:bg-gray-700"
                                />
                                <Input
                                    className="uppercase"
                                    value={formData.inputBackgroundColor}
                                    onChange={e => setFormData({ ...formData, inputBackgroundColor: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="md:col-span-2">
                            <Input
                                label="Logo URL"
                                value={formData.logoUrl}
                                onChange={e => setFormData({ ...formData, logoUrl: e.target.value })}
                                placeholder="https://example.com/logo.png"
                            />
                        </div>
                    </div>
                </div>

                {/* Menu Tables */}
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Menu Items</h2>
                        <Button type="button" onClick={addMenuItem} icon={<Plus size={16} />}>Add Item</Button>
                    </div>

                    <DataTable
                        data={menuItems}
                        columns={columns}
                        keyExtractor={(item, idx) => item.id || idx}
                        emptyMessage="No menu items configured."
                    />
                </div>

                <div className="flex justify-end pt-4">
                    <Button type="submit">
                        Save Changes
                    </Button>
                </div>
            </form>
        </div>
    );
};

