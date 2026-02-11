import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { PageList } from './ui/PageList';
import { PageEditor } from './ui/PageEditor';
import { PortalHistory } from './ui/PortalHistory';
import { HistoryPreview } from './ui/HistoryPreview';

export const PortalModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<PageList />} />
            <Route path="pages" element={<PageList />} />
            <Route path="editor/:id" element={<PageEditor />} />
            <Route path="new" element={<PageEditor isNew />} />
            <Route path="pages/:id/history" element={<PortalHistory />} />
            <Route path="history-preview/:historyId" element={<HistoryPreview />} />
        </Routes>
    );
};
