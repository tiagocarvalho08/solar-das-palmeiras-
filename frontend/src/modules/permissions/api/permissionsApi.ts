import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1/permissions',
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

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
}

export const permissionsApi = {
    getPermissions: (params?: any) => api.get('/', { params }).then(res => res.data),

    requestPermission: (data: { permissionId: string; justification: string; expiresAt?: string }) =>
        api.post('/request', data).then(res => res.data),

    getPendingApprovals: () => api.get('/pending-approvals').then(res => res.data),

    getMyRequests: () => api.get('/requests/my').then(res => res.data),

    approveRequest: (id: string, data: { approverId?: string; password?: string; expiresAt?: string }) =>
        api.patch(`/request/${id}/approve`, data).then(res => res.data),

    denyRequest: (id: string, data: { approverId: string; reason: string }) =>
        api.patch(`/request/${id}/deny`, data).then(res => res.data),

    resubmitRequest: (id: string, data: { justification: string; expiresAt?: string }) =>
        api.patch(`/request/${id}/resubmit`, data).then(res => res.data),

    getUserPermissions: (userId: string) => api.get(`/user/${userId}`).then(res => res.data),

    updateUserPermission: (userId: string, permissionId: string, expiresAt: string) =>
        api.patch(`/user/${userId}/permission/${permissionId}`, { expiresAt }).then(res => res.data),

    revokeUserPermission: (userId: string, permissionId: string) =>
        api.delete(`/user/${userId}/permission/${permissionId}`).then(res => res.data),

    revokeMyPermission: (permissionId: string) =>
        api.delete(`/my/${permissionId}`).then(res => res.data)
};
