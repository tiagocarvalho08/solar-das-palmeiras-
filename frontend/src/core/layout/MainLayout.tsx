import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { Sidebar } from './Sidebar';
import { clsx } from 'clsx';

export const MainLayout: React.FC = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <TopBar onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />

            <div className="flex flex-1 relative">
                <Sidebar isOpen={isSidebarOpen} />

                <main
                    className={clsx(
                        "flex-1 p-6 transition-all duration-300",
                        isSidebarOpen ? "ml-64" : "ml-0 lg:ml-20"
                    )}
                >
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};
