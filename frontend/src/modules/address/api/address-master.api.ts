import type { AddressMaster } from '../types';

const API_URL = '/api/address-master';

export const AddressMasterApi = {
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
