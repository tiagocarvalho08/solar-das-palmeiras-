import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { blogApi } from '../api/blogApi';
import type { BlogPost, BlogSetting } from '../api/blogApi';
import { MarkdownViewer } from '../../../core/ui/MarkdownViewer';
import { useDebounce } from '../../../core/hooks/useDebounce';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, Calendar, User, Clock, ArrowRight, Star, Search, X, Menu, Linkedin, Check, Link as LinkIcon } from 'lucide-react';

export const BlogPublicPage: React.FC = () => {
    const { t } = useTranslation('blog');
    const { slug } = useParams<{ slug: string }>();
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [post, setPost] = useState<BlogPost | null>(null);
    const [settings, setSettings] = useState<BlogSetting | null>(null);
    const [loading, setLoading] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [allCategories, setAllCategories] = useState<string[]>([]);
    const [copied, setCopied] = useState(false);

    // State for Search and Filter
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const debouncedSearch = useDebounce(searchQuery, 600);

    // Initial Load (Settings and Categories)
    useEffect(() => {
        loadSettings();
        loadAllCategories();
    }, []);

    const loadAllCategories = async () => {
        try {
            const res = await blogApi.getPosts({ limit: 100 }); // Busca posts para extrair categorias
            const items = res.data
                .map(p => p.menuItem)
                .filter((val): val is string => !!val);
            setAllCategories(Array.from(new Set(items)).sort());
        } catch (err) {
            console.error('Error loading initial categories', err);
        }
    };

    // Fetch Posts when filters change
    useEffect(() => {
        if (!slug) {
            loadPosts();
        }
    }, [debouncedSearch, activeCategory, slug]);

    useEffect(() => {
        if (slug) {
            loadPostContent(slug);
        } else {
            // SEO for Blog Home
            document.title = settings?.title || 'Blog';
            updateMetaTags({
                description: settings?.subtitle || '',
                'og:title': settings?.title || 'Blog',
                'og:description': settings?.subtitle || '',
                'og:type': 'website'
            });
        }
    }, [slug, settings]);

    // SEO Effect for Post
    useEffect(() => {
        if (slug && post) {
            const title = `${post.title} | ${settings?.title || 'Blog'}`;
            document.title = title;
            
            updateMetaTags({
                description: post.summary || '',
                'og:title': title,
                'og:description': post.summary || '',
                'og:image': post.coverImage || '',
                'og:url': window.location.href,
                'og:type': 'article'
            });

            // JSON-LD Structured Data
            const jsonLd = {
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                "headline": post.title,
                "image": post.coverImage ? [post.coverImage] : [],
                "datePublished": post.publishedAt,
                "dateModified": post.updatedAt,
                "author": [{
                    "@type": "Person",
                    "name": post.author?.fullName || 'Admin',
                    "url": window.location.origin
                }]
            };

            const script = document.createElement('script');
            script.type = 'application/ld+json';
            script.id = 'json-ld-post';
            script.text = JSON.stringify(jsonLd);
            document.head.appendChild(script);

            return () => {
                const oldScript = document.getElementById('json-ld-post');
                if (oldScript) oldScript.remove();
            };
        }
    }, [post, settings, slug]);

    // Scroll to top when post changes
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [slug]);

    const updateMetaTags = (tags: Record<string, string>) => {
        Object.entries(tags).forEach(([name, content]) => {
            if (!content) return;
            const attr = name.startsWith('og:') ? 'property' : 'name';
            let el = document.querySelector(`meta[${attr}="${name}"]`);
            if (!el) {
                el = document.createElement('meta');
                el.setAttribute(attr, name);
                document.head.appendChild(el);
            }
            el.setAttribute('content', content);
        });
    };

    const loadSettings = async () => {
        try {
            const res = await blogApi.getSettings();
            setSettings(res.data);
        } catch (err) {
            console.error('Error loading blog settings', err);
        }
    };

    const loadPosts = async () => {
        setLoading(true);
        try {
            const res = await blogApi.getPosts({
                search: debouncedSearch.length >= 3 ? debouncedSearch : undefined,
                category: activeCategory || undefined,
                limit: 20
            });
            setPosts(res.data);
        } catch (err) {
            console.error('Error loading posts', err);
        } finally {
            setLoading(false);
        }
    };

    const loadPostContent = async (slug: string) => {
        setLoading(true);
        try {
            const res = await blogApi.getPostBySlug(slug);
            setPost(res.data);
        } catch (err) {
            console.error('Error loading post', err);
        } finally {
            setLoading(false);
        }
    };


    const featuredPost = useMemo(() => posts.find(p => p.isFeatured), [posts]);

    const resetFilters = () => {
        setSearchQuery('');
        setActiveCategory(null);
        setIsMenuOpen(false);
    };

    if (loading && !settings) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    if (!settings) return null;

    // Advanced CSS Engine (Injecting dynamic typography)
    const dynamicStyles = (
        <style>
            {`
                :root {
                    --blog-bg: ${settings.bgColor || '#f9fafb'};
                    --blog-hero-bg: ${settings.heroBgColor || '#ffffff'};
                    --blog-footer-bg: ${settings.footerBgColor || '#ffffff'};
                    --blog-menu-bg: ${settings.menuBgColor || '#ffffff'};
                    
                    --h1-font: "${settings.h1Font || 'Inter'}", sans-serif;
                    --h1-color: ${settings.h1Color || '#111827'};
                    --h1-size: ${settings.h1Size || '3.5rem'};
                    
                    --h2-font: "${settings.h2Font || 'Inter'}", sans-serif;
                    --h2-color: ${settings.h2Color || '#1f2937'};
                    --h2-size: ${settings.h2Size || '2rem'};
                    
                    --h3-font: "${settings.h3Font || 'Inter'}", sans-serif;
                    --h3-color: ${settings.h3Color || '#374151'};
                    --h3-size: ${settings.h3Size || '1.5rem'};
                    
                    --text-font: "${settings.textFont || 'Inter'}", sans-serif;
                    --text-color: ${settings.textColor || '#4b5563'};
                    --text-size: ${settings.textSize || '1.125rem'};
                }
                .blog-h1 { font-family: var(--h1-font); color: var(--h1-color); font-size: var(--h1-size); line-height: 1.1; }
                .blog-h2 { font-family: var(--h2-font); color: var(--h2-color); font-size: var(--h2-size); }
                .blog-h3 { font-family: var(--h3-font); color: var(--h3-color); font-size: var(--h3-size); }
                .blog-body { font-family: var(--text-font); color: var(--text-color); font-size: var(--text-size); }
                
                @media (max-width: 768px) {
                    .blog-h1 { font-size: calc(var(--h1-size) * 0.7); }
                    .blog-h2 { font-size: calc(var(--h2-size) * 0.8); }
                }
            `}
        </style>
    );

    // --- Components ---

    const renderPostCard = (p: BlogPost, isFeaturedFull = false) => (
        <Link
            key={p.id}
            to={`/blog/${p.slug}`}
            className={`group bg-white rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 overflow-hidden flex flex-col ${isFeaturedFull ? 'md:col-span-3 lg:col-span-3' : ''}`}
        >
            {p.coverImage && (
                <div className="w-full aspect-[21/9] md:aspect-[21/8] overflow-hidden relative">
                    <img src={p.coverImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" alt={p.title} />
                </div>
            )}
            <div className="p-8 md:p-12 flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                    {p.isFeatured && (
                        <span className="flex items-center gap-1 text-[10px] font-black text-yellow-600 uppercase tracking-[0.2em] px-4 py-2 bg-yellow-50 rounded-full">
                            <Star className="w-3 h-3 fill-yellow-600" /> {t('home.featured', 'DESTAQUE')}
                        </span>
                    )}
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest px-1">
                        {format(new Date(p.displayDate || p.publishedAt), 'dd MMM yyyy', { locale: ptBR })}
                    </span>
                </div>
                <h2 className={`blog-h3 font-black mb-6 group-hover:text-primary-600 transition-colors line-clamp-2 leading-tight ${isFeaturedFull ? 'md:text-4xl' : ''}`}>
                    {p.title}
                </h2>
                {p.summary && (
                    <p className="blog-body leading-relaxed line-clamp-3 mb-8 font-medium opacity-80">
                        {p.summary}
                    </p>
                )}
                <div className="flex items-center text-primary-600 font-black text-xs gap-3 mt-auto pt-8 border-t border-gray-50 uppercase tracking-widest">
                    {t('home.continue_reading', 'CONTINUAR LENDO')} <ArrowRight className="w-4 h-4 group-hover:translate-x-4 transition-transform duration-500" />
                </div>
            </div>
        </Link>
    );

    const renderSidebarContent = () => (
        <div className="flex flex-col h-full">
            <div
                onClick={resetFilters}
                className="mb-12 font-black text-3xl tracking-tighter blog-h1 cursor-pointer hover:scale-105 transition-transform"
            >
                {settings.title}<span className="text-primary-600">.</span>
            </div>

            <div className="mb-10 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-primary-500 transition-colors" />
                <input
                    type="text"
                    placeholder={t('home.search_short', 'Buscar...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 transition-all text-sm font-medium"
                />
            </div>

            <nav className="space-y-2 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                {renderSidebarLink(
                    <Clock className="w-5 h-5" />,
                    t('home.recent', 'Mais Recentes'),
                    !activeCategory,
                    () => setActiveCategory(null)
                )}

                <div className="pt-10 pb-4">
                    <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] px-4 opacity-50">{t('home.menu', 'Menu')}</div>
                </div>

                {allCategories.map((cat: string) => renderSidebarLink(
                    null,
                    cat,
                    activeCategory === cat,
                    () => setActiveCategory(cat)
                ))}
            </nav>
        </div>
    );

    const renderSidebarLink = (icon: any, label: string, active = false, onClick: () => void) => (
        <button
            key={label}
            onClick={() => { onClick(); setIsMenuOpen(false); }}
            className={`w-full flex items-center gap-4 p-5 rounded-2xl transition-all ${active ? 'bg-primary-50 text-primary-600 shadow-sm' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
        >
            {icon}
            <span className="font-bold text-xs tracking-wider uppercase text-left truncate">{label}</span>
        </button>
    );

    const renderShareBar = () => {
        if (!post) return null;
        const shareUrl = `${window.location.origin}/api/v1/blog/share/${post.slug}`;
        const text = `${post.title} - ${settings?.title || 'Blog'}`;

        const handleCopy = () => {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        };

        const shares = [
            { 
                name: 'WhatsApp', 
                icon: (
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.548h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                ), 
                url: `https://api.whatsapp.com/send?text=${encodeURIComponent(text + "\n\n" + shareUrl)}`,
                color: 'hover:bg-green-50 hover:text-green-600'
            },
            { 
                name: 'LinkedIn', 
                icon: <Linkedin className="w-4 h-4" />, 
                url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
                color: 'hover:bg-blue-50 hover:text-blue-600'
            },
            { 
                name: 'X', 
                icon: (
                    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                    </svg>
                ), 
                url: `https://x.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`,
                color: 'hover:bg-gray-100 hover:text-black'
            }
        ];

        return (
            <div className="flex items-center gap-3 py-8 border-y border-gray-100 my-10">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-4">
                    {t('post.share', 'Compartilhar Artigo')}
                </span>
                <div className="flex items-center gap-2">
                    {shares.map(s => (
                        <a 
                            key={s.name}
                            href={s.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            title={s.name}
                            className={`p-3 rounded-full bg-gray-50 text-gray-400 transition-all duration-300 ${s.color}`}
                        >
                            {s.icon}
                        </a>
                    ))}
                    <button 
                        onClick={handleCopy}
                        title={t('post.copy_link', 'Copiar Link')}
                        className={`p-3 rounded-full bg-gray-50 text-gray-400 transition-all duration-300 hover:bg-primary-50 hover:text-primary-600 flex items-center justify-center`}
                    >
                        {copied ? <Check className="w-4 h-4 text-green-600" /> : <LinkIcon className="w-4 h-4" />}
                    </button>
                </div>
            </div>
        );
    };

    const renderFooter = () => (
        <footer className="py-24 mt-20" style={{ backgroundColor: 'var(--blog-footer-bg)', borderTop: '1px solid #f3f4f6' }}>
            <div className="container mx-auto px-6 text-center">
                <div
                    onClick={resetFilters}
                    className="font-black text-gray-900 mb-8 tracking-tighter text-3xl uppercase cursor-pointer"
                >
                    {settings.title}<span className="text-primary-600">.</span>
                </div>
                {settings.footerText && <p className="blog-body mb-10 max-w-xl mx-auto opacity-70 font-medium">{settings.footerText}</p>}
                <div className="text-gray-400 text-[10px] font-black uppercase tracking-[0.4em]">
                    {new Date().getFullYear()} | {t('footer.tagline', 'Engineered with Precision')}
                </div>
            </div>
        </footer>
    );

    // --- Main Layout Rendering ---

    if (slug && post) {
        return (
            <div className="min-h-screen bg-white blog-body">
                {dynamicStyles}
                <header className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-b border-gray-100 z-[100]">
                    <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                        <Link to="/blog" className="flex items-center gap-3 text-gray-900 hover:text-primary-600 transition-all font-black text-xs uppercase tracking-widest group">
                            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-2 transition-transform" />
                            {t('home.back', 'Voltar')}
                        </Link>
                        <div className="font-black text-gray-900 tracking-tighter text-xl uppercase">{settings.title}</div>
                    </div>
                </header>

                <main className="pt-32 pb-32">
                    <article className="container mx-auto px-6 max-w-4xl">
                        {post.coverImage && (
                            <div className="mb-16 rounded-[3rem] overflow-hidden shadow-2xl aspect-[21/9] bg-gray-50">
                                <img src={post.coverImage} className="w-full h-full object-cover" alt={post.title} />
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-8 mb-10 text-xs text-gray-400 font-black uppercase tracking-widest">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-primary-500" />
                                {format(new Date(post.displayDate || post.publishedAt), `dd '${t('post.at', 'de')}' MMMM, yyyy`, { locale: ptBR })}
                            </div>
                            <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-primary-500" />
                                {post.author?.fullName || t('post.author', 'Autor')}
                            </div>
                        </div>

                        <h1 className="blog-h1 mb-12">
                            {post.title}
                        </h1>

                        {post.summary && (
                            <div className="mb-16 p-10 bg-gray-50 border-l-[6px] border-primary-600 rounded-r-[2.5rem] shadow-sm">
                                <p className="text-xl md:text-2xl text-gray-700 font-medium leading-relaxed italic opacity-90">
                                    {post.summary}
                                </p>
                            </div>
                        )}

                        <div className="prose prose-lg md:prose-xl max-w-none prose-primary blog-body">
                            <MarkdownViewer content={post.content} />
                        </div>

                        {renderShareBar()}
                    </article>
                </main>
                {renderFooter()}
            </div>
        );
    }

    return (
        <div className="min-h-screen blog-body" style={{ backgroundColor: 'var(--blog-bg)' }}>
            {dynamicStyles}

            {/* Mobile Header */}
            <header className="lg:hidden fixed top-0 w-full z-[100] h-20 px-6 flex items-center justify-between border-b border-gray-100" style={{ backgroundColor: 'var(--blog-menu-bg)' }}>
                <div onClick={resetFilters} className="font-black text-2xl tracking-tighter uppercase cursor-pointer">
                    {settings.title}<span className="text-primary-600">.</span>
                </div>
                <button onClick={() => setIsMenuOpen(true)} className="p-3 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors">
                    <Menu className="w-6 h-6 text-gray-900" />
                </button>
            </header>

            {/* Mobile Menu Drawer */}
            {isMenuOpen && (
                <div className="fixed inset-0 z-[200] lg:hidden">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsMenuOpen(false)} />
                    <aside className="absolute right-0 top-0 h-full w-4/5 shadow-2xl p-8 overflow-y-auto animate-in slide-in-from-right duration-300" style={{ backgroundColor: 'var(--blog-menu-bg)' }}>
                        <div className="flex justify-end mb-8">
                            <button onClick={() => setIsMenuOpen(false)} className="p-3 bg-gray-50 rounded-2xl">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                        {renderSidebarContent()}
                    </aside>
                </div>
            )}

            {settings.layout === 'left-menu' ? (
                <div className="flex">
                    {/* Desktop Sidebar */}
                    <aside className="w-96 border-r border-gray-100 hidden lg:flex flex-col sticky top-0 h-screen p-12 overflow-y-auto custom-scrollbar" style={{ backgroundColor: 'var(--blog-menu-bg)' }}>
                        {renderSidebarContent()}
                    </aside>

                    {/* Content Area */}
                    <div className="flex-1 overflow-auto pt-20 lg:pt-0">
                        <div className="container mx-auto px-6 lg:px-16 py-16">
                            <div className="mb-20">
                                <h1 className="blog-h1 tracking-tighter mb-4">
                                    {activeCategory || t('home.recent', 'Recentes')}
                                </h1>
                                {debouncedSearch && <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-4 ml-1">{t('home.results_for', 'Resultados para')}: <span className="text-primary-600">"{debouncedSearch}"</span></p>}
                            </div>

                            <div className="space-y-16">
                                {!activeCategory && !debouncedSearch && featuredPost && renderPostCard(featuredPost, true)}

                                {posts.length === 0 ? (
                                    <div className="py-20 text-center bg-white rounded-[3rem] border border-dashed border-gray-200">
                                        <Search className="w-16 h-16 text-gray-200 mx-auto mb-6" />
                                        <h3 className="blog-h3 mb-2">{t('home.nothing_found', 'Nada Encontrado')}</h3>
                                        <p className="text-gray-400 font-medium">{t('home.try_another', 'Tente outros filtros.')}</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-12 lg:gap-16">
                                        {posts.filter(p => !(!activeCategory && !debouncedSearch && p.isFeatured)).map(p => renderPostCard(p))}
                                    </div>
                                )}
                            </div>
                        </div>
                        {renderFooter()}
                    </div>
                </div>
            ) : (
                <>
                    {/* Simple Layout Header */}
                    <section className="pt-48 pb-32 text-center" style={{ backgroundColor: 'var(--blog-hero-bg)' }}>
                        <div className="container mx-auto px-6">
                            <h1 onClick={resetFilters} className="blog-h1 mb-10 tracking-tighter cursor-pointer">
                                {settings.title}
                            </h1>
                            <p className="blog-body text-xl max-w-2xl mx-auto opacity-70 font-medium leading-relaxed">
                                {settings.subtitle || t('home.hero_description', 'Novidades e histórias sobre como estamos transformando o futuro digital.')}
                            </p>

                            <div className="mt-16 max-w-lg mx-auto relative group">
                                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400 group-focus-within:text-primary-500 transition-all" />
                                <input
                                    type="text"
                                    placeholder={t('home.search', 'Buscar artigos...')}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-16 pr-8 py-6 bg-white border border-gray-100 rounded-[2rem] shadow-xl focus:outline-none focus:ring-4 focus:ring-primary-500/10 transition-all font-bold text-lg"
                                />
                            </div>
                        </div>
                    </section>

                    <main className="container mx-auto px-6 py-24">
                        {(activeCategory || debouncedSearch) && (
                            <div className="mb-16 flex justify-between items-end border-b border-gray-100 pb-10">
                                <div>
                                    <h2 className="blog-h2 font-black">
                                        {activeCategory ? `${t('home.category', 'Categoria')}: ${activeCategory}` : t('home.results_for', 'Resultados')}
                                    </h2>
                                    <span className="text-gray-400 font-black uppercase text-[10px] tracking-[0.3em] mt-3 block">{posts.length} {t('home.results', 'RESULTADOS')}</span>
                                </div>
                                <button
                                    onClick={resetFilters}
                                    className="flex items-center gap-3 text-[10px] font-black text-red-500 hover:text-red-700 transition-colors uppercase tracking-[0.2em]"
                                >
                                    <X className="w-4 h-4" /> {t('home.clear_filters', 'LIMPAR')}
                                </button>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-16">
                            {!activeCategory && !debouncedSearch && featuredPost && renderPostCard(featuredPost, true)}
                            {posts.filter(p => !(!activeCategory && !debouncedSearch && p.isFeatured)).map(p => renderPostCard(p))}
                        </div>
                    </main>
                    {renderFooter()}
                </>
            )}
        </div>
    );
};
