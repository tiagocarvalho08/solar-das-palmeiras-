import React from 'react';
import { Route, Routes } from 'react-router-dom';
import SftpDashboardPage from './pages/SftpDashboardPage';

export const SftpImportModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<SftpDashboardPage />} />
        </Routes>
    );
};

export default SftpImportModule;
