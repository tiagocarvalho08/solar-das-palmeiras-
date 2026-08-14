import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { clsx } from 'clsx';

interface MarkdownViewerProps {
    content: string;
    className?: string;
}

export const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ content, className }) => {
    return (
        <div className={clsx(
            "prose prose-sm md:prose-base max-w-none",
            "prose-headings:text-foreground prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl",
            "prose-p:text-foreground/90 prose-p:leading-relaxed",
            "prose-strong:text-foreground prose-strong:font-bold",
            "prose-ul:text-foreground/90 prose-li:marker:text-primary",
            "prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none",
            "prose-table:w-full prose-table:border-collapse prose-table:border prose-table:border-white/10",
            "prose-th:border prose-th:border-white/10 prose-th:bg-white/5 prose-th:p-2 prose-th:text-left prose-th:text-white",
            "prose-td:border prose-td:border-white/10 prose-td:p-2 prose-td:text-white/80",
            className
        )}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {content}
            </ReactMarkdown>
        </div>
    );
};
