import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../../modules/auth/context/AuthContext';
import { customizationApi } from '../../modules/customization/api/customizationApi';

// Events that indicate user activity
const ACTIVITY_EVENTS = [
    'mousedown',
    'mousemove',
    'keydown',
    'scroll',
    'touchstart',
    'click'
];

export const useInactivity = () => {
    const { isAuthenticated, logout } = useAuth();
    const [timeoutMinutes, setTimeoutMinutes] = useState<number>(15); // Default 15 min
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Fetch configuration from backend
    useEffect(() => {
        if (isAuthenticated) {
            const fetchConfig = async () => {
                try {
                    // Fetch specifically auth module config
                    const authConfig: any[] = await customizationApi.getModuleConfig('auth');

                    if (Array.isArray(authConfig)) {
                        const timeoutConfig = authConfig.find((s: any) => s.key === 'inactivity_timeout');
                        if (timeoutConfig && timeoutConfig.value) {
                            const minutes = parseInt(timeoutConfig.value, 10);
                            if (!isNaN(minutes) && minutes > 0) {
                                setTimeoutMinutes(minutes);
                            }
                        }
                    }
                } catch (error) {
                    console.error('Failed to fetch inactivity config, using default 15m', error);
                }
            };
            fetchConfig();
        }
    }, [isAuthenticated]);

    const handleLogout = useCallback(() => {
        if (isAuthenticated) {
            console.log('Inactivity timeout reached. Logging out...');
            logout();
        }
    }, [isAuthenticated, logout]);

    const resetTimer = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }

        if (isAuthenticated) {
            timerRef.current = setTimeout(handleLogout, timeoutMinutes * 60 * 1000);
        }
    }, [isAuthenticated, timeoutMinutes, handleLogout]);

    useEffect(() => {
        if (!isAuthenticated) return;

        // Initial set
        resetTimer();

        // Throttled event handler to avoid performance issues
        let throttled = false;
        const handleActivity = () => {
            if (!throttled) {
                resetTimer();
                throttled = true;
                setTimeout(() => { throttled = false; }, 1000); // Throttle for 1 sec
            }
        };

        ACTIVITY_EVENTS.forEach(event => {
            window.addEventListener(event, handleActivity);
        });

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
            ACTIVITY_EVENTS.forEach(event => {
                window.removeEventListener(event, handleActivity);
            });
        };
    }, [isAuthenticated, resetTimer]);

    return null;
};
