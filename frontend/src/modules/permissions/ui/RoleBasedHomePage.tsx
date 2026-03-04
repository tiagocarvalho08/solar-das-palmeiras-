import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader, Card, Button, DataTable, Input, useToast, Select } from '../../../core/ui';
import { permissionsApi } from '../api/permissionsApi';
import { Save, ArrowUp, ArrowDown, Trash2, Plus } from 'lucide-react';
import { extractErrorMessage } from '../../../core/utils/error';

interface GroupHomeConfig {
    groupId: string;
    homePath: string;
    priority: number;
    group?: {
        name: string;
    };
}

interface PermissionGroup {
    id: string;
    name: string;
}

export const RoleBasedHomePage: React.FC = () => {
    const { t } = useTranslation(['permissions', 'common']);
    const { success, error: showError } = useToast();

    const [configs, setConfigs] = useState<GroupHomeConfig[]>([]);
    const [groups, setGroups] = useState<PermissionGroup[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [configsRes, groupsRes] = await Promise.all([
                permissionsApi.getGroupHomeConfigs(),
                permissionsApi.getGroups({ limit: 1000 })
            ]);
            setConfigs(configsRes || []);
            setGroups(groupsRes.data || []);
        } catch (err) {
            showError(t('common:errors.loadData'));
        } finally {
            setLoading(false);
        }
    }, [showError, t]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleAdd = () => {
        const remainingGroups = groups.filter((g: PermissionGroup) => !configs.some((c: GroupHomeConfig) => c.groupId === g.id));
        if (remainingGroups.length === 0) return;

        setConfigs([
            ...configs,
            {
                groupId: remainingGroups[0].id,
                homePath: '',
                priority: configs.length,
                group: { name: remainingGroups[0].name }
            }
        ]);
    };

    const handleRemove = (groupId: string) => {
        const newConfigs = configs.filter((c: GroupHomeConfig) => c.groupId !== groupId).map((c: GroupHomeConfig, i: number) => ({ ...c, priority: i }));
        setConfigs(newConfigs);
    };

    const handleMove = (index: number, direction: 'up' | 'down') => {
        const newConfigs = [...configs];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;

        if (targetIndex < 0 || targetIndex >= newConfigs.length) return;

        [newConfigs[index], newConfigs[targetIndex]] = [newConfigs[targetIndex], newConfigs[index]];

        // Update priorities
        const reordered = newConfigs.map((c: GroupHomeConfig, i: number) => ({ ...c, priority: i }));
        setConfigs(reordered);
    };

    const handleUpdatePath = (groupId: string, path: string) => {
        setConfigs(configs.map((c: GroupHomeConfig) => c.groupId === groupId ? { ...c, homePath: path } : c));
    };

    const handleUpdateGroup = (oldGroupId: string, newGroupId: string) => {
        const group = groups.find((g: PermissionGroup) => g.id === newGroupId);
        setConfigs(configs.map((c: GroupHomeConfig) => c.groupId === oldGroupId ? { ...c, groupId: newGroupId, group: { name: group?.name || '' } } : c));
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            await permissionsApi.updateGroupHomeConfigs({
                items: configs.map((c: GroupHomeConfig) => ({
                    groupId: c.groupId,
                    homePath: c.homePath,
                    priority: c.priority
                }))
            });
            success(t('home.saveSuccess'));
        } catch (err) {
            showError(extractErrorMessage(err, t));
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 space-y-6">
            <PageHeader
                title={t('home.title')}
                subtitle={t('home.subtitle')}
                action={
                    <Button onClick={handleSave} loading={saving} disabled={configs.length === 0}>
                        <Save size={18} className="mr-2" />
                        {t('common:save')}
                    </Button>
                }
            />

            <Card>
                <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-sm font-medium text-gray-700">{t('home.title')}</h3>
                    <Button variant="secondary" size="sm" onClick={handleAdd} disabled={groups.length === configs.length}>
                        <Plus size={16} className="mr-1" />
                        {t('home.addConfig')}
                    </Button>
                </div>

                <DataTable
                    data={configs}
                    loading={loading}
                    keyExtractor={(item: GroupHomeConfig) => item.groupId}
                    columns={[
                        {
                            header: t('home.priority'),
                            className: 'w-[100px]',
                            cell: (_: GroupHomeConfig, index: number) => (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        disabled={index === 0}
                                        onClick={() => handleMove(index, 'up')}
                                        title={t('home.moveUp')}
                                    >
                                        <ArrowUp size={14} />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        disabled={index === configs.length - 1}
                                        onClick={() => handleMove(index, 'down')}
                                        title={t('home.moveDown')}
                                    >
                                        <ArrowDown size={14} />
                                    </Button>
                                </div>
                            )
                        },
                        {
                            header: t('home.group'),
                            cell: (row: GroupHomeConfig) => (
                                <Select
                                    value={row.groupId}
                                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleUpdateGroup(row.groupId, e.target.value)}
                                    options={groups.map((g: PermissionGroup) => ({
                                        label: g.name,
                                        value: g.id,
                                        disabled: configs.some((c: GroupHomeConfig) => c.groupId === g.id && c.groupId !== row.groupId)
                                    }))}
                                    className="min-w-[200px]"
                                />
                            )
                        },
                        {
                            header: t('home.path'),
                            cell: (row: GroupHomeConfig) => (
                                <Input
                                    value={row.homePath}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleUpdatePath(row.groupId, e.target.value)}
                                    placeholder={t('home.pathPlaceholder')}
                                />
                            )
                        },
                        {
                            header: '',
                            className: 'w-[50px]',
                            cell: (row: GroupHomeConfig) => (
                                <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleRemove(row.groupId)}>
                                    <Trash2 size={16} />
                                </Button>
                            )
                        }
                    ]}
                />

                {configs.length === 0 && !loading && (
                    <div className="p-8 text-center text-gray-500 italic">
                        {t('home.noConfigs')}
                    </div>
                )}
            </Card>
        </div>
    );
};
