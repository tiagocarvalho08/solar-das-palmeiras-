import React from 'react';

interface FooterLink {
    label: string;
    url: string;
}

interface FooterColumn {
    title: string;
    links: FooterLink[];
}

interface FooterMenuSessionProps {
    logoUrl?: string;
    description?: string;
    columns: FooterColumn[];
    socialLinks?: FooterLink[];
    bgColor?: string;
    textColor?: string;
    titleColor?: string;
}

export const FooterMenuSession: React.FC<FooterMenuSessionProps> = ({
    logoUrl,
    description,
    columns = [],
    socialLinks = [],
    bgColor = '#000000',
    textColor = '#d1d5db',
    titleColor = '#ffffff'
}) => {
    return (
        <footer className="py-16 px-4 md:px-8" style={{ backgroundColor: bgColor }}>
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
                {/* Brand Column */}
                <div className="lg:col-span-1">
                    {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="h-10 mb-6 object-contain" />
                    ) : (
                        <h3 className="text-2xl font-bold mb-6" style={{ color: titleColor }}>Logo</h3>
                    )}
                    <p className="mb-6 text-sm leading-relaxed" style={{ color: textColor }}>
                        {description || 'Empresa líder em tecnologia e inovação.'}
                    </p>

                    {/* Social Links */}
                    <div className="flex gap-4">
                        {socialLinks.map((link, idx) => (
                            <a
                                key={idx}
                                href={link.url}
                                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
                            >
                                {/* Simple dot placeholder for social icon logic - can be expanded */}
                                <span className="text-xs text-white uppercase">{link.label.substring(0, 2)}</span>
                            </a>
                        ))}
                    </div>
                </div>

                {/* Link Columns */}
                <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-8">
                    {columns.map((col, idx) => (
                        <div key={idx}>
                            <h4
                                className="font-bold mb-4 uppercase text-sm tracking-wider"
                                style={{ color: titleColor }}
                            >
                                {col.title}
                            </h4>
                            <ul className="space-y-3">
                                {col.links.map((link, lIdx) => (
                                    <li key={lIdx}>
                                        <a
                                            href={link.url}
                                            className="text-sm hover:underline transition-all hover:opacity-100 opacity-80"
                                            style={{ color: textColor }}
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>

            <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-white/10 text-center text-xs opacity-60 flex flex-col md:flex-row justify-between items-center gap-4" style={{ color: textColor }}>
                <p>&copy; {new Date().getFullYear()} Todos os direitos reservados.</p>
                <div className="flex gap-6">
                    <a href="#" className="hover:underline">Privacidade</a>
                    <a href="#" className="hover:underline">Termos</a>
                </div>
            </div>
        </footer>
    );
};
