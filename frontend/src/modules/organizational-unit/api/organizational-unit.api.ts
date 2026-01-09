import type { CreateOrganizationalUnitDto, OrganizationalUnit, OrganizationalUnitListResponse, UpdateOrganizationalUnitDto } from '../types';

const API_URL = '/api/v1/organizational-units';

export const OrganizationalUnitApi = {
    findAll: async (page = 1, limit = 10, search?: string, parentId?: string, validAt?: string): Promise<OrganizationalUnitListResponse> => {
        // Map params to API standard
        const params = new URLSearchParams();
        params.append('page', page.toString());
        params.append('limit', limit.toString());

        if (search) params.append('q', search);
        if (parentId) params.append('filters[parentId]', parentId);
        if (validAt) params.append('filters[validAt]', validAt);

        const response = await fetch(`${API_URL}?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch organizational units');
        return response.json();
    },

    getTree: async (): Promise<OrganizationalUnit[]> => {
        const res = await fetch(`${API_URL}/tree`);
        if (!res.ok) throw new Error('Failed to fetch tree');
        return res.json();
    },

    findOne: async (id: string): Promise<OrganizationalUnit> => {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error('Failed to fetch organizational unit');
        return res.json();
    },

    create: async (data: CreateOrganizationalUnitDto): Promise<OrganizationalUnit> => {
        const res = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to create organizational unit');
        }
        return res.json();
    },

    update: async (id: string, data: UpdateOrganizationalUnitDto): Promise<OrganizationalUnit> => {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to update organizational unit');
        }
        return res.json();
    },

    remove: async (id: string): Promise<void> => {
        const res = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to delete organizational unit');
        }
    },

    // --- Hierarchy ---

    setManager: async (id: string, managerId: string): Promise<void> => {
        const res = await fetch(`${API_URL}/${id}/manager`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ managerId }),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to set manager');
        }
    },

    getUsers: async (id: string): Promise<any[]> => {
        const res = await fetch(`${API_URL}/${id}/users`);
        if (!res.ok) throw new Error('Failed to fetch unit users');
        return res.json();
    },

    addUsers: async (id: string, userIds: string[]): Promise<void> => {
        const res = await fetch(`${API_URL}/${id}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userIds }),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to add users');
        }
    },

    removeUsers: async (id: string, userIds: string[]): Promise<void> => {
        const res = await fetch(`${API_URL}/${id}/users`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userIds }),
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || 'Failed to remove users');
        }
    },
};
