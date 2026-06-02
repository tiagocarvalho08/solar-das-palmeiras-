import { apiClient } from '../../../core/api/apiClient';
import type { DumontStatementEntry } from '../types';

export interface CreateStatementDto {
    account_id: string;
    functionality_name: string;
    status: string;
    credits_consumed: number;
    detailed_text: string;
    delivery_summary?: string;
    credits_justification?: string;
    observations?: string;
    created_at?: string;
}

export interface UpdateStatementDto {
    functionality_name?: string;
    status?: string;
    credits_consumed?: number;
    detailed_text?: string;
    delivery_summary?: string;
    credits_justification?: string;
    observations?: string;
    created_at?: string;
}

export const DumontStatementService = {
    async findByAccount(
        accountId: string,
        userOuId: string,
        params?: { page?: number; limit?: number; q?: string },
    ): Promise<{ data: DumontStatementEntry[]; meta: any }> {
        const response = await apiClient.get(`/dumont/statement/account/${accountId}`, {
            params: { ...params, userOuId },
        });
        return response.data;
    },

    async getTotalCredits(accountId: string): Promise<{ total: number }> {
        const response = await apiClient.get(`/dumont/statement/account/${accountId}/credits`);
        return response.data;
    },

    async getWeeklyStats(accountId: string): Promise<{ 
        total: number; 
        projectedTotal: number;
        weeklyLimit: number; 
        averageWeeklyUsage: number; 
        projectedAverageWeeklyUsage: number;
        isClosed: boolean; 
    }> {
        const response = await apiClient.get(`/dumont/statement/account/${accountId}/stats`);
        return response.data;
    },

    async findOne(id: string): Promise<DumontStatementEntry> {
        const response = await apiClient.get(`/dumont/statement/${id}`);
        return response.data;
    },

    async create(dto: CreateStatementDto, user: { id: string; name?: string; email?: string }): Promise<DumontStatementEntry> {
        const response = await apiClient.post('/dumont/statement', { ...dto, user });
        return response.data;
    },

    async update(id: string, dto: UpdateStatementDto, user: { id: string; name?: string; email?: string }): Promise<DumontStatementEntry> {
        const response = await apiClient.put(`/dumont/statement/${id}`, { ...dto, user });
        return response.data;
    },

    async remove(id: string, user: { id: string; name?: string; email?: string }): Promise<void> {
        await apiClient.delete(`/dumont/statement/${id}`, { data: { user } });
    },
};
