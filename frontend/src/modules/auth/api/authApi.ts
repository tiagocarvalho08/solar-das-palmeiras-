import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1',
});

export const authApi = {
    login: (credentials: any) => api.post('/auth/login', credentials),
    verifyMfa: (data: any) => api.post('/auth/mfa/verify', data),
    // Callbacks de social auth redirecionam o navegador, não são chamadas de API diretas aqui geralmente
};
