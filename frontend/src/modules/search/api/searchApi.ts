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

export interface PaginatedSearchResponse {
    data: SearchResult[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export const searchModules = async (query: string, page = 1): Promise<PaginatedSearchResponse> => {
    const response = await axios.get<PaginatedSearchResponse>(`/api/v1/search`, {
        params: { q: query, page },
    });
    return response.data;
};
