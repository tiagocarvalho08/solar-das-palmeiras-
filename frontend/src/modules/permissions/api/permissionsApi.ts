import { apiClient } from '../../../core/api/apiClient';

// Set default auth header if token exists (assuming it is stored in localStorage or handled by interceptor elsewhere)
// For now, following the simple pattern.

export interface Permission {
    id: string;
    module: string;
    name: string;
    description: string;
    isSensitive: boolean;
    responsibleUnitId?: string;
}

export interface PermissionRequest {
    id: string;
    userId: string;
    permissionId: string;
    status: 'PENDING' | 'APPROVED' | 'DENIED' | 'EXPIRED';
    requestedAt: string;
    requestedExpiresAt?: string;
    approverUserId?: string;
    denialReason?: string;
    isResubmission: boolean;
    justification?: string;
    permission: Permission;
    user?: {
        fullName: string;
    };
}

export interface UserPermission {
    id: string;
    userId: string;
    permissionId: string;
    grantedAt: string;
    expiresAt?: string;
    permission: Permission;
    isFromGroup?: boolean;
    groupName?: string;
}

export const permissionsApi = {
    getPermissions: (params?: any) => apiClient.get('/permissions', { params }).then((res: any) => res.data),

    requestPermission: (data: { permissionId: string; justification: string; expiresAt?: string }) =>
        apiClient.post('/permissions/request', data).then((res: any) => res.data),

    getPendingApprovals: () => apiClient.get('/permissions/pending-approvals').then((res: any) => res.data),

    getMyRequests: () => apiClient.get('/permissions/requests/my').then((res: any) => res.data),

    approveRequest: (id: string, data: { approverId?: string; password?: string; expiresAt?: string }) =>
        apiClient.patch(`/permissions/request/${id}/approve`, data).then((res: any) => res.data),

    denyRequest: (id: string, data: { approverId: string; reason: string }) =>
        apiClient.patch(`/permissions/request/${id}/deny`, data).then((res: any) => res.data),

    resubmitRequest: (id: string, data: { justification: string; expiresAt?: string }) =>
        apiClient.patch(`/permissions/request/${id}/resubmit`, data).then((res: any) => res.data),

    getUserPermissions: (userId: string) => apiClient.get(`/permissions/user/${userId}`).then((res: any) => res.data),

    updateUserPermission: (userId: string, permissionId: string, expiresAt: string) =>
        apiClient.patch(`/permissions/user/${userId}/permission/${permissionId}`, { expiresAt }).then((res: any) => res.data),

    revokeUserPermission: (userId: string, permissionId: string) =>
        apiClient.delete(`/permissions/user/${userId}/permission/${permissionId}`).then((res: any) => res.data),

    grantUserPermission: (userId: string, permissionId: string, expiresAt?: string) =>
        apiClient.post(`/permissions/user/${userId}/permission/${permissionId}`, { expiresAt }).then((res: any) => res.data),

    revokeMyPermission: (permissionId: string) =>
        apiClient.delete(`/permissions/my/${permissionId}`).then((res: any) => res.data),

    // Permission Groups
    getGroups: (params?: any) => apiClient.get('/permissions/groups', { params }).then((res: any) => res.data),
    getGroup: (id: string) => apiClient.get(`/permissions/groups/${id}`).then((res: any) => res.data),
    createGroup: (data: any) => apiClient.post('/permissions/groups', data).then((res: any) => res.data),
    updateGroup: (id: string, data: any) => apiClient.put(`/permissions/groups/${id}`, data).then((res: any) => res.data),
    deleteGroup: (id: string) => apiClient.delete(`/permissions/groups/${id}`).then((res: any) => res.data),
    addGroupPermissions: (id: string, permissionIds: string[]) =>
        apiClient.post(`/permissions/groups/${id}/permissions`, { permissionIds }).then((res: any) => res.data),
    removeGroupPermission: (id: string, permissionId: string) =>
        apiClient.delete(`/permissions/groups/${id}/permissions/${permissionId}`).then((res: any) => res.data),
    assignGroupsToUser: (userId: string, groupIds: string[]) =>
        apiClient.post(`/permissions/groups/user/${userId}`, { groupIds }).then((res: any) => res.data),
    getUserGroups: (userId: string) => apiClient.get(`/permissions/groups/user/${userId}`).then((res: any) => res.data),

    // Role-Based Home
    getGroupHomeConfigs: () => apiClient.get('/permissions/groups/home-configs').then((res: any) => res.data),
    updateGroupHomeConfigs: (data: { items: { groupId: string; homePath: string; priority: number }[] }) =>
        apiClient.patch('/permissions/groups/home-configs', data).then((res: any) => res.data),
    getMyHome: () => apiClient.get('/permissions/my-home').then((res: any) => res.data),
};
