import { Routes, Route } from 'react-router-dom';
import { SearchResults } from './ui/SearchResults';

export const SearchModule = () => (
    <Routes>
        <Route index element={<SearchResults />} />
    </Routes>
);
