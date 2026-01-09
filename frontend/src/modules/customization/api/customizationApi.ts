import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1'
});

export const customizationApi = {
    getSettings: async () => {
        const response = await api.get('/settings');
        return response.data;
    },
    updateSettings: async (settings: any) => {
        const response = await api.put('/settings', settings);
        return response.data;
    }
};
