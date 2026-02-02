import { Routes, Route } from 'react-router-dom';
import { SquadList } from './SquadList';
import { SquadForm } from './SquadForm';
import { KanbanBoard } from './KanbanBoard';

export const KanbanModule = () => {
    return (
        <Routes>
            <Route path="squads" element={<SquadList />} />
            <Route path="squads/new" element={<SquadForm />} />
            <Route path="squads/:id/edit" element={<SquadForm />} />
            <Route path="board/:sprintId" element={<KanbanBoard />} />
        </Routes>
    );
};

