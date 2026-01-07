import React, { useState } from 'react';
import { PageHeader } from '../../core/ui';
import { UnitSelector } from './components/UnitSelector';
import { ManagerAssignment } from './components/ManagerAssignment';
import { UnitUserList } from './components/UnitUserList';

export const HierarchyPage: React.FC = () => {
    const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">

            <PageHeader
                title="Hierarquia"
                subtitle="Gerencie gestores e colaboradores por unidade"
            />

            <div className="flex flex-1 overflow-hidden">
                {/* Left Sidebar: Unit List */}
                <div className="w-1/3 border-r border-gray-200 bg-gray-50/50 flex flex-col">
                    <div className="p-4 border-b border-gray-100">
                        <h2 className="text-sm font-medium text-gray-900 uppercase tracking-wider">Unidades</h2>
                    </div>
                    <div className="flex-1 overflow-y-auto p-4">
                        <UnitSelector
                            onSelect={(id) => setSelectedUnitId(id)}
                            label="Selecionar Unidade na Árvore"
                        />    </div>
                </div>

                {/* Right Content: Details */}
                <div className="flex-1 overflow-y-auto bg-gray-50 p-6 space-y-6">
                    {selectedUnitId ? (
                        <>
                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Gestão da Unidade</h3>
                                <ManagerAssignment unitId={selectedUnitId} />
                            </div>

                            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex-1">
                                <h3 className="text-lg font-medium text-gray-900 mb-4">Colaboradores</h3>
                                <UnitUserList unitId={selectedUnitId} />
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400">
                            <div className="text-lg">Selecione uma unidade para gerenciar</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
