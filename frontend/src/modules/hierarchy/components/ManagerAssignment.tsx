import React, { useState, useEffect } from 'react';
import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import { usersApi } from '../../users/api/usersApi';
import type { User } from '../../users/api/usersApi';
import type { OrganizationalUnit } from '../../organizational-unit/types';
import { useToast } from '../../../core/ui/toast';
import { User as UserIcon } from 'lucide-react';
import { useUI } from '../../../core/contexts/UIContext';
import { AsyncSelect } from '../../../core/ui/AsyncSelect';

interface ManagerAssignmentProps {
    unitId: string;
}

export const ManagerAssignment: React.FC<ManagerAssignmentProps> = ({ unitId }) => {
    const { success, error } = useToast();
    const { confirm } = useUI();
    const [unit, setUnit] = useState<OrganizationalUnit | null>(null);

    // Refresh unit details when ID changes
    useEffect(() => {
        loadUnit();
    }, [unitId]);

    const loadUnit = async () => {
        try {
            const data = await OrganizationalUnitApi.findOne(unitId);
            setUnit(data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchUsers = async (query: string) => {
        if (!query || query.length < 2) return [];
        const res = await usersApi.getAll({ q: query, limit: 10 });
        return res.data;
    };

    const handleSelectManager = async (user: User | null) => {
        if (!user) return;

        const confirmed = await confirm({
            title: 'Definir Gestor',
            description: `Deseja definir ${user.fullName} como gestor desta unidade?`,
            variant: 'primary'
        });

        if (confirmed) {
            try {
                await OrganizationalUnitApi.setManager(unitId, user.id);
                success('Gestor atualizado com sucesso');
                loadUnit();
            } catch (err: any) {
                const msg = err.response?.data?.message || err.message || 'Erro ao definir gestor';
                error(msg);
            }
        }
    };

    return (
        <div className="space-y-4">
            {/* Current Manager Display */}
            <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
                <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                    <UserIcon size={20} />
                </div>
                <div>
                    <div className="text-sm text-gray-500">Gestor Atual</div>
                    <div className="font-medium text-gray-900">
                        {unit?.manager ? (unit.manager as any).fullName : 'Não definido'}
                    </div>
                </div>
            </div>

            {/* Manager Search via AsyncSelect */}
            <div className="relative">
                <AsyncSelect<User>
                    label="Alterar Gestor"
                    placeholder="Buscar novo gestor..."
                    value={null} // We don't keep local state of selected, it acts as an action trigger
                    onChange={handleSelectManager}
                    loadOptions={fetchUsers}
                    getOptionLabel={(user) => user.fullName}
                    getOptionValue={(user) => user.id}
                    renderOption={(user) => (
                        <div>
                            <div className="font-medium text-gray-900">{user.fullName}</div>
                            <div className="text-xs text-gray-500">{user.personalEmail}</div>
                        </div>
                    )}
                />
            </div>
        </div>
    );
};
