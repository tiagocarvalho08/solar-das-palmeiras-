import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { SettingsPage } from './SettingsPage';

export const CustomizationModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<SettingsPage />} />
        </Routes>
    );
};
