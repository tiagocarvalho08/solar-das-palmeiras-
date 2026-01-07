import axios from 'axios';

export interface SearchResult {
    id: string;
    name: string;
    description: string;
    key: string;
    menuItems: Array<{
        title?: string;
        label?: string;
        route?: string;
        path?: string;
        icon?: string;
    }>;
}

export const searchModules = async (query: string): Promise<SearchResult[]> => {
    const response = await axios.get<SearchResult[]>(`http://localhost:3000/api/search`, {
        params: { q: query },
    });
    return response.data;
};
