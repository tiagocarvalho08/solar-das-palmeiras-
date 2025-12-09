import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { TaskList } from './TaskList';
import { TaskForm } from './TaskForm';

export const TasksModule: React.FC = () => {
    return (
        <Routes>
            <Route index element={<TaskList />} />
            <Route path="new" element={<TaskForm />} />
            <Route path=":id/edit" element={<TaskForm />} />
        </Routes>
    );
};
