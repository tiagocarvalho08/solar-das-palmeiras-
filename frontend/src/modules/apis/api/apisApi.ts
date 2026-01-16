import { apiClient } from '../../../core/api/apiClient';

export const apisApi = {
    findAll: () => apiClient.get('/apis').then(res => res.data),
    search: (query: string) => apiClient.get(`/apis/search?q=${encodeURIComponent(query)}`).then(res => res.data),
    findOne: (id: string) => apiClient.get(`/apis/${id}`).then(res => res.data),
    test: (apiId: string, endpointId: string, data: any) =>
        apiClient.post(`/apis/${apiId}/endpoints/${endpointId}/test`, data).then(res => res.data),
    fetchModules: () => apiClient.get('/modules').then(res => res.data.data),
};
