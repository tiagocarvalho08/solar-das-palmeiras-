import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { BlogEditorPage } from './BlogEditorPage';
import { BlogPostForm } from './BlogPostForm';
import { BlogSettingsPage } from './BlogSettingsPage';

export const BlogModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<BlogEditorPage />} />
            <Route path="new" element={<BlogPostForm />} />
            <Route path="edit/:id" element={<BlogPostForm />} />
            <Route path="settings" element={<BlogSettingsPage />} />
        </Routes>
    );
};
