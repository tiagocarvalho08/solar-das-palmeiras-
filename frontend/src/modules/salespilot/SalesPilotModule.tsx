import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { SalesPilotDashboard } from './ui/SalesPilotDashboard';
import { LeadDetails } from './ui/LeadDetails';
import { CampaignEditor } from './ui/CampaignEditor';

import { SalesPilotLayout } from './ui/SalesPilotLayout';

import { CampaignList } from './ui/CampaignList';

export const SalesPilotModule: React.FC = () => {
    return (
        <Routes>
            <Route element={<SalesPilotLayout />}>
                <Route index element={<SalesPilotDashboard />} />
                <Route path="leads" element={<SalesPilotDashboard />} />
                <Route path="leads/:id" element={<LeadDetails />} />
                <Route path="campaigns" element={<CampaignList />} />
                <Route path="campaigns/new" element={<CampaignEditor />} />
                <Route path="campaigns/:id" element={<CampaignEditor />} />
            </Route>
        </Routes>
    );
};
