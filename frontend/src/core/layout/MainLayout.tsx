import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TopBar } from './TopBar';
import { Sidebar } from '../ui';
import { clsx } from 'clsx';

export const MainLayout: React.FC = () => {
    // Start closed on mobile (check width), open on desktop
    const [isSidebarOpen, setIsSidebarOpen] = useState(() => window.innerWidth >= 1024);

    return (
        <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--background-color, #f9fafb)' }}>
            <TopBar onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />

            <div className="flex flex-1 relative">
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
                        "flex-1 p-4 md:p-6 transition-all duration-300 w-full",
                        // Mobile: always ml-0 (sidebar is overlay)
                        // Desktop: ml-64 if open, ml-20 if closed (mini)
                        "ml-0",
                        isSidebarOpen ? "lg:ml-64" : "lg:ml-20"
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
