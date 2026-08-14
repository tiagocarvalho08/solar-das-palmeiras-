import type { AddressMaster } from '../types';

import { apiClient } from '../../../core/api/apiClient';
import type { PaginatedResponse } from './address.api';

export const AddressMasterApi = {
    findAll: async (page = 1, limit = 10, search?: string, cep?: string, active?: string): Promise<PaginatedResponse<AddressMaster>> => {
        const params: any = { page, limit };
        if (search) params.q = search;
        if (cep) params['filters[cep]'] = cep;
        if (active && active !== 'all') params['filters[active]'] = active;

        const response = await apiClient.get<PaginatedResponse<AddressMaster>>('/address-master', { params });
        return response.data;
    },
    findByCep: async (cep: string): Promise<AddressMaster> => {
        const response = await apiClient.get<AddressMaster>(`/address-master/by-cep`, { params: { cep } });
        return response.data;
    },

    importCsv: async (file: File): Promise<{ totalRows: number; importedRows: number; errors: any[] }> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await apiClient.post('/address-master/import/csv', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    }
};
