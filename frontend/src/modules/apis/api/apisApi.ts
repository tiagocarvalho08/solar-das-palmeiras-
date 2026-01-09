import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1/apis',
});

export const apisApi = {
    findAll: () => api.get('/').then(res => res.data),
    search: (query: string) => api.get(`/search?q=${encodeURIComponent(query)}`).then(res => res.data),
    findOne: (id: string) => api.get(`/${id}`).then(res => res.data),
    test: (apiId: string, endpointId: string, data: any) =>
        api.post(`/${apiId}/endpoints/${endpointId}/test`, data).then(res => res.data),
    fetchModules: () => axios.get('/api/v1/modules').then(res => res.data.data),
};
