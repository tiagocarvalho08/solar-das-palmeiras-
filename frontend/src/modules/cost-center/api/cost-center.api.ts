import type { CostCenter, CostCenterListResponse, CreateCostCenterDto, UpdateCostCenterDto } from '../types';

const API_URL = '/api/v1/cost-centers';

export const CostCenterApi = {
    findAll: async (page = 1, limit = 10, search?: string, isActive?: string): Promise<CostCenterListResponse> => {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        if (search) params.append('q', search);
        if (isActive && isActive !== 'all') params.append('filters[isActive]', isActive);

        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch cost centers');
        return response.json();
    },

    findOne: async (id: string): Promise<CostCenter> => {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch cost center');
        return response.json();
    },

    create: async (data: CreateCostCenterDto): Promise<CostCenter> => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create cost center');
        }
        return response.json();
    },

    update: async (id: string, data: UpdateCostCenterDto): Promise<CostCenter> => {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to update cost center');
        }
        return response.json();
    },

    setStatus: async (id: string, isActive: boolean): Promise<CostCenter> => {
        const response = await fetch(`${API_URL}/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isActive }),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to update status');
        }
        return response.json();
    }
};
