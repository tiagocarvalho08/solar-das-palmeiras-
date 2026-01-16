import { apiClient } from '../../../core/api/apiClient';

export const customizationApi = {
    getSettings: async () => {
        const response = await apiClient.get('/settings');
        return response.data;
    },
    updateSettings: async (settings: any) => {
        const response = await apiClient.put('/settings', settings);
        return response.data;
    }
};
