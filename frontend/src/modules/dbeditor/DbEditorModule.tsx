import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { TableList } from './ui/TableList';
import { RecordList } from './ui/RecordList';

export const DbEditorModule: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<TableList />} />
            <Route path="/:tableName" element={<RecordList />} />
        </Routes>
    );
};
