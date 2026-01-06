import axios from 'axios';

export interface SearchResult {
    id: string;
    name: string;
    description: string;
    key: string;
    menuItems: Array<{
        path: string;
        key: string;
    }>;
}

export const searchModules = async (query: string): Promise<SearchResult[]> => {
    const response = await axios.get<SearchResult[]>(`/api/search`, {
        params: { q: query },
    });
    return response.data;
};
