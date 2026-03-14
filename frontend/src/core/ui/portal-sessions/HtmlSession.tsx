import React from 'react';
import { RenderHtml } from '../RenderHtml';

interface HtmlSessionProps {
    html_content: string;
    bgColor?: string;
    padding?: string;
}

export const HtmlSession: React.FC<HtmlSessionProps> = ({
    html_content,
    bgColor = 'transparent',
    padding = '0'
}) => {
    return (
        <div
            className="w-full flex flex-col"
            style={{
                backgroundColor: bgColor,
                padding: padding
            }}
        >
            <RenderHtml html={html_content} />
        </div>
    );
};
