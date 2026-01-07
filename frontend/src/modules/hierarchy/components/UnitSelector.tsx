import { OrganizationalUnitApi } from '../../organizational-unit/api/organizational-unit.api';
import type { OrganizationalUnit } from '../../organizational-unit/types';
import { AsyncSelect } from '../../../core/ui/AsyncSelect';

interface UnitSelectorProps {
    onSelect: (unitId: string) => void;
    label?: string;
    placeholder?: string;
}

export function UnitSelector({ onSelect, label = "Buscar Unidade", placeholder = "Digite o nome da unidade..." }: UnitSelectorProps) {

    const fetchUnits = async (query: string) => {
        try {
            const res = await OrganizationalUnitApi.findAll(1, 100, query);
            return res.items;
        } catch (error) {
            return [];
        }
    };

    // We need to fetch the full object of selectedId if we want to show its label initially.
    // Ideally AsyncSelect handles "value" as object or ID. My implementation expects object "T | null".
    // Since we only have ID here, the initial render might only show ID or need a separate fetch.
    // For now, I'll allow searching to select. Ideally user passes full object or I fetch it.
    // Given the previous code didn't pre-fill label from ID without fetching list, standard AsyncSelect behavior applies.

    // Small hack: if we want to show selected label, we'd need the object.

    return (
        <div className="space-y-4">
            <AsyncSelect<OrganizationalUnit>
                label={label}
                placeholder={placeholder}
                value={null} // We treat this as a selector action for now, or need to manage full object state in parent
                onChange={(val) => val && onSelect(val.id)}
                loadOptions={fetchUnits}
                getOptionLabel={(u) => u.name}
                getOptionValue={(u) => u.id}
                renderOption={(u) => (
                    <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-gray-500">{u.code}</div>
                    </div>
                )}
            />
        </div>
    );
};
