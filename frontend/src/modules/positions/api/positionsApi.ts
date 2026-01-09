import axios from 'axios';

const API_URL = '/api/v1/positions';

export const positionsApi = {
    getAll: (params?: any) => axios.get(API_URL, { params }),
    getById: (id: string) => axios.get(`${API_URL}/${id}`),
    getActive: () => axios.get(API_URL, { params: { status: 'ACTIVE' } }),
    create: (data: any) => axios.post(API_URL, data),
    update: (id: string, data: any) => axios.patch(`${API_URL}/${id}`, data),
    delete: (id: string) => axios.delete(`${API_URL}/${id}`),
};
