import { apiClient } from '../../../core/api/apiClient';

const BASE_URL = '/positions';

export const positionsApi = {
    getAll: (params?: any) => apiClient.get(BASE_URL, { params }),
    getById: (id: string) => apiClient.get(`${BASE_URL}/${id}`),
    getActive: () => apiClient.get(BASE_URL, { params: { status: 'ACTIVE' } }),
    create: (data: any) => apiClient.post(BASE_URL, data),
    update: (id: string, data: any) => apiClient.patch(`${BASE_URL}/${id}`, data),
    delete: (id: string) => apiClient.delete(`${BASE_URL}/${id}`),
};
