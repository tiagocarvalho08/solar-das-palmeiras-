import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { jwtDecode } from 'jwt-decode';
import { authEvents } from '../../../core/api/apiClient';

interface AuthContextType {
    user: any | null;
    isAuthenticated: boolean;
    login: (tokens: any) => void;
    logout: () => void;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<any | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAuth = () => {
            const storedUser = localStorage.getItem('user');
            const token = localStorage.getItem('access_token');

            if (storedUser && token) {
                try {
                    const decoded: any = jwtDecode(token);
                    const currentTime = Date.now() / 1000;

                    if (decoded.exp < currentTime) {
                        // Token expired
                        logout();
                    } else {
                        setUser(JSON.parse(storedUser));
                    }
                } catch (e) {
                    // Invalid token
                    logout();
                }
            }
            setLoading(false);
        };

        checkAuth();

        // Listen for unauthorized events from apiClient
        const handleUnauthorized = () => {
            logout();
        };

        const handleForbidden = () => {
            window.location.href = '/unauthorized';
        };

        authEvents.addEventListener('auth:unauthorized', handleUnauthorized);
        authEvents.addEventListener('auth:forbidden', handleForbidden);

        return () => {
            authEvents.removeEventListener('auth:unauthorized', handleUnauthorized);
            authEvents.removeEventListener('auth:forbidden', handleForbidden);
        };
    }, []);

    const login = (data: any) => {
        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
    };

    const logout = useCallback(() => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};
