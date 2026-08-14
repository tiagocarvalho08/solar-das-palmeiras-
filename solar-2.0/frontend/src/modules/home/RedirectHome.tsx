import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { permissionsApi } from '../permissions/api/permissionsApi';
import { HomePage } from './HomePage';

export const RedirectHome: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const resolveHome = async () => {
            try {
                const res = await permissionsApi.getMyHome();
                if (res?.homePath && res.homePath !== '/') {
                    navigate(res.homePath, { replace: true });
                } else {
                    setLoading(false);
                }
            } catch (err: any) {
                console.error('Failed to resolve custom home:', err);
                setLoading(false);
            }
        };

        resolveHome();
    }, [navigate]);

    if (loading) {
        return (
            <div className="flex h-[80vh] w-full items-center justify-center p-8">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <div className="text-gray-500 font-medium animate-pulse">
                        Direcionando para sua página inicial...
                    </div>
                </div>
            </div>
        );
    }

    return <HomePage />;
};
