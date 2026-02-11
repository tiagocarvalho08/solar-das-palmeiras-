import React from 'react';

interface ModuleEmbedSessionProps {
    moduleRoute: string;
    title?: string;
}

export const ModuleEmbedSession: React.FC<ModuleEmbedSessionProps> = ({ moduleRoute, title }) => {
    return (
        <section className="py-12 bg-gray-50 border-y border-gray-200">
            <div className="container mx-auto px-4">
                {title && (
                    <h2 className="text-2xl font-bold mb-8 text-center text-gray-900">{title}</h2>
                )}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <iframe
                        src={moduleRoute}
                        className="w-full min-h-[600px] border-none"
                        title={title || "Module Content"}
                    />
                </div>
            </div>
        </section>
    );
};
