import { apiClient } from '../../../core/api/apiClient';

export const authApi = {
    login: (credentials: any) => apiClient.post('/auth/login', credentials),
    verifyMfa: (data: any) => apiClient.post('/auth/mfa/verify', data),
    verifyForcePasswordChange: (data: any) => apiClient.post('/auth/force-password/verify', data),
    getAuthConfig: () => apiClient.get('/auth/config'),
    // Callbacks de social auth redirecionam o navegador, não são chamadas de API diretas aqui geralmente
};
