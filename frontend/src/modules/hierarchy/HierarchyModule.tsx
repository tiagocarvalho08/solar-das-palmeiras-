import { Routes, Route } from 'react-router-dom';
import { HierarchyPage } from './HierarchyPage';

export const HierarchyModule = () => {
    return (
        <Routes>
            <Route index element={<HierarchyPage />} />
        </Routes>
    );
};
