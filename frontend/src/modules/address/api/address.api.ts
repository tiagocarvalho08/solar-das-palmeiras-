import type { Address } from '../types';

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

export const AddressApi = {
    findAll: async (page = 1, limit = 10, active?: string): Promise<PaginatedResponse<Address>> => {
        const params: any = { page, limit };
        if (active && active !== 'all') params['filters[active]'] = active;

        const response = await apiClient.get<PaginatedResponse<Address>>('/addresses', { params });
        return response.data;
    },

    findOne: async (id: string): Promise<Address> => {
        const response = await apiClient.get<Address>(`/addresses/${id}`);
        return response.data;
    },

    create: async (data: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await apiClient.post<Address>('/addresses', data);
        return response.data;
    },

    update: async (id: string, data: { numero?: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await apiClient.put<Address>(`/addresses/${id}`, data);
        return response.data;
    }
};
