import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { DriveListPage } from './ui/DriveListPage';

const DriveModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<DriveListPage />} />
        </Routes>
    );
};

export default DriveModule;
