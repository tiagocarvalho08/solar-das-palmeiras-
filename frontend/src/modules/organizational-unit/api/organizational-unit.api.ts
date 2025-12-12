import type { CreateOrganizationalUnitDto, OrganizationalUnit, OrganizationalUnitListResponse, UpdateOrganizationalUnitDto } from '../types';

const API_URL = '/api/v1/organizational-units';

export const OrganizationalUnitApi = {
    findAll: async (page = 1, limit = 10, search = '', parentId = '', validAt = ''): Promise<OrganizationalUnitListResponse> => {
        const params = new URLSearchParams({
            page: page.toString(),
            limit: limit.toString(),
            search,
            ...(parentId && { parentId }),
            ...(validAt && { validAt }),
        });
        const res = await fetch(`${API_URL}?${params}`);
        if (!res.ok) throw new Error('Failed to fetch organizational units');
        return res.json();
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
};
