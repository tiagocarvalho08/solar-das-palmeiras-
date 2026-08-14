import { apiClient } from '../../../core/api/apiClient';
import type { DumontAccount } from '../types';

export const DumontAccountService = {
    async findAll(params?: { page?: number; limit?: number; q?: string }): Promise<{ data: DumontAccount[]; meta: any }> {
        const response = await apiClient.get('/dumont/accounts', { params });
        return response.data;
    },

    async findAccessible(userOuId: string): Promise<DumontAccount[]> {
        const response = await apiClient.get('/dumont/accounts/accessible', {
            params: { userOuId },
        });
        return response.data;
    },

    async findOne(id: string): Promise<DumontAccount> {
        const response = await apiClient.get(`/dumont/accounts/${id}`);
        return response.data;
    },

    async create(data: { 
        name: string; 
        organizational_unit_id: string; 
        start_date?: string; 
        weekly_credits_limit?: number; 
        end_date?: string | null; 
    }): Promise<DumontAccount> {
        const response = await apiClient.post('/dumont/accounts', data);
        return response.data;
    },

    async update(
        id: string, 
        data: Partial<{ 
            name: string; 
            organizational_unit_id: string; 
            start_date: string; 
            weekly_credits_limit: number; 
            end_date: string | null; 
        }>
    ): Promise<DumontAccount> {
        const response = await apiClient.put(`/dumont/accounts/${id}`, data);
        return response.data;
    },
};
