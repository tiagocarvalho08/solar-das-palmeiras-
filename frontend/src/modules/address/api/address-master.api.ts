import type { AddressMaster } from '../types';

const API_URL = '/api/v1/address-master';
import type { PaginatedResponse } from './address.api';

export const AddressMasterApi = {
    findAll: async (page = 1, limit = 10, search?: string, cep?: string, active?: string): Promise<PaginatedResponse<AddressMaster>> => {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
        });
        if (search) params.append('q', search);
        if (cep) params.append('filters[cep]', cep);
        if (active && active !== 'all') params.append('filters[active]', active);

        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch address masters');
        return response.json();
    },
    findByCep: async (cep: string): Promise<AddressMaster> => {
        const response = await fetch(`${API_URL}/by-cep?cep=${cep}`);
        if (!response.ok) throw new Error('CEP not found or error fetching data');
        return response.json();
    },

    importCsv: async (file: File): Promise<{ totalRows: number; importedRows: number; errors: any[] }> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(`${API_URL}/import/csv`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) throw new Error('Failed to import CSV');
        return response.json();
    }
};
