
import React, { useState } from 'react';
import { useTheme } from '../../../core/theme/ThemeContext';
import type { MenuItem } from '../../../core/theme/ThemeContext';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input } from '../../../core/ui';

export const SettingsPage: React.FC = () => {
    const { settings, updateSettings } = useTheme();

    const [formData, setFormData] = useState({
        title: settings.title,
        primaryColor: settings.primaryColor,
        inputBackgroundColor: settings.inputBackgroundColor || '#ffffff',
        logoUrl: settings.logoUrl || '',
    });

    const [menuItems, setMenuItems] = useState<MenuItem[]>(settings.menuItems);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        await updateSettings({
            ...formData,
            menuItems
        });
        alert('Settings saved!');
    };

    const addMenuItem = () => {
        setMenuItems([...menuItems, { label: 'New Item', path: '/path', icon: 'Circle' }]);
    };

    const updateMenuItem = (index: number, field: keyof MenuItem, value: string) => {
        const updated = [...menuItems];
        updated[index] = { ...updated[index], [field]: value };
        setMenuItems(updated);
    };

    const removeMenuItem = (index: number) => {
        setMenuItems(menuItems.filter((_, i) => i !== index));
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <h1 className="text-2xl font-bold text-gray-800">Platform Customization</h1>

            <form onSubmit={handleSave} className="space-y-6">
                {/* General Settings */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-800 border-b pb-2">General</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input
                            label="Platform Title"
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                        />

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    value={formData.primaryColor}
                                    onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                                    className="h-10 w-12 p-1 border border-gray-300 rounded-lg cursor-pointer bg-white"
                                />
                                <Input
                                    className="uppercase"
                                    value={formData.primaryColor}
                                    onChange={e => setFormData({ ...formData, primaryColor: e.target.value })}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Input Background Color</label>
                            <div className="flex gap-2">
                                <input
                                    type="color"
                                    value={formData.inputBackgroundColor}
                                    onChange={e => setFormData({ ...formData, inputBackgroundColor: e.target.value })}
                                    className="h-10 w-12 p-1 border border-gray-300 rounded-lg cursor-pointer bg-white"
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

                {/* Menu Editor */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                    <div className="flex items-center justify-between border-b pb-2">
                        <h2 className="text-lg font-semibold text-gray-800">Menu Items</h2>
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={addMenuItem}
                            icon={<Plus size={16} />}
                        >
                            Add Item
                        </Button>
                    </div>

                    <div className="space-y-3">
                        {menuItems.map((item, index) => (
                            <div key={index} className="flex gap-3 items-start bg-gray-50 p-3 rounded-lg border border-gray-100">
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <Input
                                        placeholder="Label"
                                        value={item.label}
                                        onChange={e => updateMenuItem(index, 'label', e.target.value)}
                                    />
                                    <Input
                                        placeholder="Path"
                                        value={item.path}
                                        onChange={e => updateMenuItem(index, 'path', e.target.value)}
                                    />
                                    <Input
                                        placeholder="Icon (Lucide Name)"
                                        value={item.icon}
                                        onChange={e => updateMenuItem(index, 'icon', e.target.value)}
                                    />
                                </div>
                                <Button
                                    type="button"
                                    // variant="danger" -> Making it icon only but red using basic styles for now or could add icon-only variant
                                    className="p-2 text-red-500 hover:bg-red-50 bg-transparent border-none shadow-none"
                                    onClick={() => removeMenuItem(index)}
                                    title="Remove Item"
                                >
                                    <Trash2 size={18} />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-end">
                    <Button type="submit">
                        Save Changes
                    </Button>
                </div>
            </form>
        </div>
    );
};

