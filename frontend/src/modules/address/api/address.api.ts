import type { Address } from '../types';

const API_URL = '/api/addresses';

export const AddressApi = {
    findAll: async (page = 1, limit = 20): Promise<{ items: Address[]; meta: any }> => {
        const response = await fetch(`${API_URL}?page=${page}&limit=${limit}`);
        return response.json();
    },

    findOne: async (id: string): Promise<Address> => {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Address not found');
        return response.json();
    },

    create: async (data: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create address');
        return response.json();
    },

    update: async (id: string, data: { numero?: string; complemento?: string; apelido?: string }): Promise<Address> => {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update address');
        return response.json();
    }
};
