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
    getPermissions: (params?: any) => apiClient.get('/permissions', { params }).then(res => res.data),

    requestPermission: (data: { permissionId: string; justification: string; expiresAt?: string }) =>
        apiClient.post('/permissions/request', data).then(res => res.data),

    getPendingApprovals: () => apiClient.get('/permissions/pending-approvals').then(res => res.data),

    getMyRequests: () => apiClient.get('/permissions/requests/my').then(res => res.data),

    approveRequest: (id: string, data: { approverId?: string; password?: string; expiresAt?: string }) =>
        apiClient.patch(`/permissions/request/${id}/approve`, data).then(res => res.data),

    denyRequest: (id: string, data: { approverId: string; reason: string }) =>
        apiClient.patch(`/permissions/request/${id}/deny`, data).then(res => res.data),

    resubmitRequest: (id: string, data: { justification: string; expiresAt?: string }) =>
        apiClient.patch(`/permissions/request/${id}/resubmit`, data).then(res => res.data),

    getUserPermissions: (userId: string) => apiClient.get(`/permissions/user/${userId}`).then(res => res.data),

    updateUserPermission: (userId: string, permissionId: string, expiresAt: string) =>
        apiClient.patch(`/permissions/user/${userId}/permission/${permissionId}`, { expiresAt }).then(res => res.data),

    revokeUserPermission: (userId: string, permissionId: string) =>
        apiClient.delete(`/permissions/user/${userId}/permission/${permissionId}`).then(res => res.data),

    grantUserPermission: (userId: string, permissionId: string, expiresAt?: string) =>
        apiClient.post(`/permissions/user/${userId}/permission/${permissionId}`, { expiresAt }).then(res => res.data),

    revokeMyPermission: (permissionId: string) =>
        apiClient.delete(`/permissions/my/${permissionId}`).then(res => res.data),

    // Permission Groups
    getGroups: (params?: any) => apiClient.get('/permissions/groups', { params }).then(res => res.data),
    getGroup: (id: string) => apiClient.get(`/permissions/groups/${id}`).then(res => res.data),
    createGroup: (data: any) => apiClient.post('/permissions/groups', data).then(res => res.data),
    updateGroup: (id: string, data: any) => apiClient.put(`/permissions/groups/${id}`, data).then(res => res.data),
    deleteGroup: (id: string) => apiClient.delete(`/permissions/groups/${id}`).then(res => res.data),
    addGroupPermissions: (id: string, permissionIds: string[]) =>
        apiClient.post(`/permissions/groups/${id}/permissions`, { permissionIds }).then(res => res.data),
    removeGroupPermission: (id: string, permissionId: string) =>
        apiClient.delete(`/permissions/groups/${id}/permissions/${permissionId}`).then(res => res.data),
    assignGroupsToUser: (userId: string, groupIds: string[]) =>
        apiClient.post(`/permissions/groups/user/${userId}`, { groupIds }).then(res => res.data),
    getUserGroups: (userId: string) => apiClient.get(`/permissions/groups/user/${userId}`).then(res => res.data),
};
