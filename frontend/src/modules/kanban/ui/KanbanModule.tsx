import { Routes, Route } from 'react-router-dom';
import { SquadList } from './SquadList';
import { SquadForm } from './SquadForm';
import { CardTypeManager } from './CardTypeManager';
import { KanbanBoard } from './KanbanBoard';
import { WorkspacePage } from './WorkspacePage';

export const KanbanModule = () => {
    return (
        <Routes>
            <Route path="squads" element={<SquadList />} />
            <Route path="squads/new" element={<SquadForm />} />
            <Route path="squads/:id/edit" element={<SquadForm />} />
            <Route path="card-types" element={<CardTypeManager />} />
            <Route path="board/:sprintId" element={<KanbanBoard />} />
            <Route path="workspace" element={<WorkspacePage />} />
            <Route path="workspace/:squadId" element={<WorkspacePage />} />
        </Routes>
    );
};

