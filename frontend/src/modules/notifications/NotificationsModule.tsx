
import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { NotificationList } from './ui/NotificationList';

import { NotificationSender } from './ui/NotificationSender';

export const NotificationsModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<NotificationList />} />
            <Route path="send" element={<NotificationSender />} />
        </Routes>
    );
};
