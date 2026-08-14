// import type { AuditEntry } from '../types'; 

export interface AuditEntry {
    id: string;
    operation: string;
    // Add other fields if needed for type safety
}

import { apiClient } from '../../../core/api/apiClient';

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export const auditApi = {
    findAll: async (page = 1, limit = 20, filters?: any): Promise<PaginatedResponse<any>> => {
        const params: any = { page, limit };

        if (filters) {
            params.filters = JSON.stringify(filters);
        }

        const response = await apiClient.get<PaginatedResponse<any>>('/audit', { params });
        return response.data;
    },

    findOne: async (id: string) => {
        const response = await apiClient.get(`/audit/${id}`);
        return response.data;
    }
};
