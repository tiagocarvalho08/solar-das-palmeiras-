import { Routes, Route } from 'react-router-dom';
import { PositionList } from './PositionList';
import { PositionForm } from './PositionForm';

export const PositionsModule = () => {
    return (
        <Routes>
            <Route index element={<PositionList />} />
            <Route path="new" element={<PositionForm />} />
            <Route path=":id/edit" element={<PositionForm />} />
        </Routes>
    );
};
