import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { CampaignList } from './ui/CampaignList';
import { CampaignForm } from './ui/CampaignForm';

export const CampaignsModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<CampaignList />} />
            <Route path="new" element={<CampaignForm />} />
            <Route path=":id/edit" element={<CampaignForm />} />
            <Route path=":id" element={<CampaignForm />} /> {/* Visualização usa o mesmo form por enquanto */}
        </Routes>
    );
};
