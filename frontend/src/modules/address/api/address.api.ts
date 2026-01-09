import type { Address } from '../types';

const API_URL = '/api/v1/addresses';

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export const AddressApi = {
    findAll: async (page = 1, limit = 10, active?: string): Promise<PaginatedResponse<Address>> => {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        if (active && active !== 'all') params.append('filters[active]', active);

        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch addresses');
        return response.json();
    },

    findOne: async (id: string): Promise<Address> => {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch address');
        return response.json();
    },

    create: async (data: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create address');
        return response.json();
    },

    update: async (id: string, data: { numero?: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update address');
        return response.json();
    }
};
