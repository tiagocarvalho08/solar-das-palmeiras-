import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { DriveListPage } from './ui/DriveListPage';
import { DriveCleanupPage } from './ui/DriveCleanupPage';
import { DriveTrashPage } from './ui/DriveTrashPage';

const DriveModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<DriveListPage />} />
            <Route path="cleanup" element={<DriveCleanupPage />} />
            <Route path="trash" element={<DriveTrashPage />} />
        </Routes>
    );
};

export default DriveModule;
