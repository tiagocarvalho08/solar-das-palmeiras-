import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { BackgroundJobsList } from './ui/BackgroundJobsList';

export const BackgroundJobsModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<BackgroundJobsList />} />
        </Routes>
    );
};

export default BackgroundJobsModule;
