import axios from 'axios';

// Create a centralized axios instance
export const apiClient = axios.create({
    baseURL: '/api/v1',
});

// Event emitter for auth errors to avoid circular dependency with AuthContext
export const authEvents = new EventTarget();

apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            // Dispatch custom event that AuthContext can listen to
            authEvents.dispatchEvent(new Event('auth:unauthorized'));
        }
        if (error.response && error.response.status === 403) {
            authEvents.dispatchEvent(new Event('auth:forbidden'));
        }
        return Promise.reject(error);
    }
);
