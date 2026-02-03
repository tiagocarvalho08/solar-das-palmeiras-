import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { TopBar } from './TopBar';
import { Sidebar } from '../ui';
import { clsx } from 'clsx';

export const MainLayout: React.FC = () => {
    // Start closed on mobile (check width), open on desktop
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024);
    const location = useLocation();

    // Pages that should occupy 100% of the horizontal space without padding
    const isFullWidthPage = location.pathname.startsWith('/kanban');

    return (
        <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--background-color, #f9fafb)' }}>
            <TopBar onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />

            <div className="flex flex-1 relative overflow-hidden">
                <Sidebar
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                />

                {/* Mobile Backdrop */}
                {isSidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-sm transition-opacity"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                )}

                <main
                    className={clsx(
                        "flex-1 transition-all duration-300",
                        isFullWidthPage ? "overflow-hidden" : "overflow-auto",
                        !isFullWidthPage && "p-4 md:p-6",
                        "ml-0",
                        isSidebarOpen ? "lg:ml-64" : "lg:ml-20"
                    )}
                >
                    <div className={clsx("h-full", !isFullWidthPage && "max-w-7xl mx-auto")}>
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};
