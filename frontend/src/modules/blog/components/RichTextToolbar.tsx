import React from 'react';
import { Bold, List, ListOrdered, Heading1, Heading2, Heading3, Quote, Code, Link } from 'lucide-react';

interface RichTextToolbarProps {
    onInsert: (prefix: string, suffix?: string) => void;
}

export const RichTextToolbar: React.FC<RichTextToolbarProps> = ({ onInsert }) => {
    return (
        <div className="flex flex-wrap gap-1 p-2 bg-gray-50 border-b border-gray-200 rounded-t-lg items-center">
            <ToolbarButton icon={<Bold className="w-4 h-4" />} onClick={() => onInsert('**', '**')} title="Negrito" />
            <ToolbarButton icon={<Code className="w-4 h-4" />} onClick={() => onInsert('`', '`')} title="Código" />
            <div className="w-px h-6 bg-gray-300 mx-1" />
            
            <ToolbarButton icon={<Heading1 className="w-4 h-4" />} onClick={() => onInsert('# ', '')} title="Título 1" />
            <ToolbarButton icon={<Heading2 className="w-4 h-4" />} onClick={() => onInsert('## ', '')} title="Título 2" />
            <ToolbarButton icon={<Heading3 className="w-4 h-4" />} onClick={() => onInsert('### ', '')} title="Título 3" />
            <div className="w-px h-6 bg-gray-300 mx-1" />
            
            <ToolbarButton icon={<List className="w-4 h-4" />} onClick={() => onInsert('- ', '')} title="Lista" />
            <ToolbarButton icon={<ListOrdered className="w-4 h-4" />} onClick={() => onInsert('1. ', '')} title="Lista Numerada" />
            <ToolbarButton icon={<Quote className="w-4 h-4" />} onClick={() => onInsert('> ', '')} title="Citação" />
            <div className="w-px h-6 bg-gray-300 mx-1" />
            
            <ToolbarButton icon={<Link className="w-4 h-4" />} onClick={() => onInsert('[', '](url)')} title="Link" />
        </div>
    );
};

const ToolbarButton: React.FC<{ icon: React.ReactNode, onClick: () => void, title: string }> = ({ icon, onClick, title }) => (
    <button
        type="button"
        onClick={onClick}
        title={title}
        className="p-2 hover:bg-white hover:shadow-sm rounded-md text-gray-600 hover:text-primary-600 transition-all border border-transparent hover:border-gray-200 flex items-center justify-center min-w-[32px] h-[32px]"
    >
        {icon}
    </button>
);
