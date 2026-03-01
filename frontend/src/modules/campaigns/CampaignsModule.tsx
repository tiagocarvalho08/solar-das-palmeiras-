import React, { useState } from 'react';
import { Routes, Route, useParams, useNavigate } from 'react-router-dom';
import { CampaignList } from './ui/CampaignList';
import { CampaignForm } from './ui/CampaignForm';
import { GoalImportHistory } from './ui/GoalImportHistory';
import { GoalList } from './ui/GoalList';
import { ImportMonitoringPage } from './ui/ImportMonitoringPage';
import { CampaignVitrinePage } from './ui/CampaignVitrinePage';

/** Wrapper para metas de uma campanha com sub-navegação */
const CampaignGoalsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [viewingImportId, setViewingImportId] = useState<string | null>(null);

    if (!id) return null;

    if (viewingImportId) {
        return (
            <div className="p-6 max-w-7xl mx-auto">
                <GoalList
                    campaignId={id}
                    importId={viewingImportId}
                    onBack={() => setViewingImportId(null)}
                />
            </div>
        );
    }

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <GoalImportHistory
                campaignId={id}
                onViewGoals={(importId) => setViewingImportId(importId)}
                onBack={() => navigate(`/campaigns/${id}/edit`)}
            />
        </div>
    );
};

export const CampaignsModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<CampaignList />} />
            <Route path="vitrine" element={<CampaignVitrinePage />} />
            <Route path="new" element={<CampaignForm />} />
            <Route path=":id/edit" element={<CampaignForm />} />
            <Route path=":id/goals" element={<CampaignGoalsPage />} />
            <Route path=":id/monitoring/:importId" element={<ImportMonitoringPage />} />
            <Route path=":id" element={<CampaignForm />} />
        </Routes>
    );
};
