import type { CostCenter, CostCenterListResponse, CreateCostCenterDto, UpdateCostCenterDto } from '../types';

import { apiClient } from '../../../core/api/apiClient';

export const CostCenterApi = {
    findAll: async (page = 1, limit = 10, search?: string, isActive?: string): Promise<CostCenterListResponse> => {
        const params: any = { page, limit };
        if (search) params.q = search;
        if (isActive && isActive !== 'all') params['filters[isActive]'] = isActive;

        const response = await apiClient.get<CostCenterListResponse>('/cost-centers', { params });
        return response.data;
    },

    findOne: async (id: string): Promise<CostCenter> => {
        const response = await apiClient.get<CostCenter>(`/cost-centers/${id}`);
        return response.data;
    },

    create: async (data: CreateCostCenterDto): Promise<CostCenter> => {
        const response = await apiClient.post<CostCenter>('/cost-centers', data);
        return response.data;
    },

    update: async (id: string, data: UpdateCostCenterDto): Promise<CostCenter> => {
        const response = await apiClient.put<CostCenter>(`/cost-centers/${id}`, data);
        return response.data;
    },

    setStatus: async (id: string, isActive: boolean): Promise<CostCenter> => {
        const response = await apiClient.put<CostCenter>(`/cost-centers/${id}/status`, { isActive });
        return response.data;
    }
};
