import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1/portal'
});

// Adicionar interceptor para token se necessário (geralmente tratado globalmente)
api.interceptors.request.use(config => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const portalApi = {
    getPages: (params?: any) => api.get('/pages', { params }),
    getPage: (slug: string) => api.get(`/pages/${slug}`),
    getAdminPage: (id: string) => api.get(`/pages/admin/${id}`),
    createPage: (data: any) => api.post('/pages', data),
    updatePage: (id: string, data: any) => api.put(`/pages/${id}`, data),
    duplicatePage: (id: string, newSlug: string) => api.post(`/pages/${id}/duplicate`, { slug: newSlug }),
    deletePage: (id: string) => api.delete(`/pages/${id}`)
};
