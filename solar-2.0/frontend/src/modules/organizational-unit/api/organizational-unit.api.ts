import type { CreateOrganizationalUnitDto, OrganizationalUnit, OrganizationalUnitListResponse, UpdateOrganizationalUnitDto } from '../types';

import { apiClient } from '../../../core/api/apiClient';

export const OrganizationalUnitApi = {
    findAll: async (page = 1, limit = 10, search?: string, parentId?: string, validAt?: string): Promise<OrganizationalUnitListResponse> => {
        const params: any = { page, limit };

        if (search) params.q = search;
        if (parentId) params['filters[parentId]'] = parentId;
        if (validAt) params['filters[validAt]'] = validAt;

        const response = await apiClient.get<OrganizationalUnitListResponse>('/organizational-units', { params });
        return response.data;
    },

    getTree: async (): Promise<OrganizationalUnit[]> => {
        const response = await apiClient.get<OrganizationalUnit[]>('/organizational-units/tree');
        return response.data;
    },

    findOne: async (id: string): Promise<OrganizationalUnit> => {
        const response = await apiClient.get<OrganizationalUnit>(`/organizational-units/${id}`);
        return response.data;
    },

    create: async (data: CreateOrganizationalUnitDto): Promise<OrganizationalUnit> => {
        const response = await apiClient.post<OrganizationalUnit>('/organizational-units', data);
        return response.data;
    },

    update: async (id: string, data: UpdateOrganizationalUnitDto): Promise<OrganizationalUnit> => {
        const response = await apiClient.put<OrganizationalUnit>(`/organizational-units/${id}`, data);
        return response.data;
    },

    remove: async (id: string): Promise<void> => {
        await apiClient.delete(`/organizational-units/${id}`);
    },

    // --- Hierarchy ---

    setManager: async (id: string, managerId: string): Promise<void> => {
        await apiClient.put(`/organizational-units/${id}/manager`, { managerId });
    },

    getUsers: async (id: string): Promise<any[]> => {
        const response = await apiClient.get<any[]>(`/organizational-units/${id}/users`);
        return response.data;
    },

    addUsers: async (id: string, userIds: string[]): Promise<void> => {
        await apiClient.post(`/organizational-units/${id}/users`, { userIds });
    },

    removeUsers: async (id: string, userIds: string[]): Promise<void> => {
        await apiClient.delete(`/organizational-units/${id}/users`, { data: { userIds } });
    },
};
