// import type { AuditEntry } from '../types'; 

export interface AuditEntry {
    id: string;
    operation: string;
    // Add other fields if needed for type safety
}

const API_URL = '/api/v1/audit';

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
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });

        if (filters) {
            // Map simple filters for backward compatibility with List component if it sends key/value
            // Or List sends exact query object
            Object.entries(filters).forEach(([key, value]) => {
                if (value) params.append(key, String(value));
            });
        }

        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch audit logs');
        return response.json();
    },

    findOne: async (id: string) => {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Audit log not found');
        return response.json();
    }
};
