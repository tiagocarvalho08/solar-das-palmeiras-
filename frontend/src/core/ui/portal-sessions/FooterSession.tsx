import React from 'react';

interface FooterLink {
    label: string;
    url: string;
}

interface FooterSessionProps {
    companyName?: string;
    links?: FooterLink[];
    bgColor?: string;
    textColor?: string;
    linkColor?: string;
}

export const FooterSession: React.FC<FooterSessionProps> = ({
    companyName = 'Minha Empresa © 2024',
    links = [],
    bgColor = '#1f2937',
    textColor = '#d1d5db',
    linkColor = '#60a5fa'
}) => {
    return (
        <footer
            className="py-12 px-4 md:px-8"
            style={{ backgroundColor: bgColor, color: textColor }}
        >
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="text-center md:text-left">
                    <p className="font-medium text-lg">{companyName}</p>
                </div>

                {links.length > 0 && (
                    <nav className="flex flex-wrap justify-center gap-6">
                        {links.map((link, index) => (
                            <a
                                key={index}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline transition-all"
                                style={{ color: linkColor }}
                            >
                                {link.label}
                            </a>
                        ))}
                    </nav>
                )}
            </div>
        </footer>
    );
};
