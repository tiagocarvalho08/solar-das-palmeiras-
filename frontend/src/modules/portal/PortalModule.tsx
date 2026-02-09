import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { PageList } from './ui/PageList';
import { PageEditor } from './ui/PageEditor';

export const PortalModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<PageList />} />
            <Route path="pages" element={<PageList />} />
            <Route path="editor/:id" element={<PageEditor />} />
            <Route path="new" element={<PageEditor isNew />} />
        </Routes>
    );
};
