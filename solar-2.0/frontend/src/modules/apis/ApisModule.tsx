import { Routes, Route } from 'react-router-dom';
import { ApiPortal } from './ui/ApiPortal';
import { ApiDetails } from './ui/ApiDetails';

export const ApisModule = () => {
    return (
        <Routes>
            <Route index element={<ApiPortal />} />
            <Route path=":id" element={<ApiDetails />} />
        </Routes>
    );
};

export default ApisModule;
