import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { blogApi } from '../api/blogApi';
import type { BlogPost } from '../api/blogApi';
import { MarkdownViewer } from '../../../core/ui/MarkdownViewer';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ChevronLeft, Calendar, User, Clock, ArrowRight } from 'lucide-react';

export const BlogPublicPage: React.FC = () => {
    const { slug } = useParams<{ slug: string }>();
    const [posts, setPosts] = useState<BlogPost[]>([]);
    const [post, setPost] = useState<BlogPost | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        if (slug) {
            blogApi.getPostBySlug(slug)
                .then(res => setPost(res.data))
                .catch(err => console.error(err))
                .finally(() => setLoading(false));
        } else {
            blogApi.getPosts()
                .then(res => setPosts(res.data))
                .catch(err => console.error(err))
                .finally(() => setLoading(false));
        }
    }, [slug]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600"></div>
            </div>
        );
    }

    // Single Post View
    if (slug && post) {
        return (
            <div className="min-h-screen bg-white">
                <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-gray-100 z-50">
                    <div className="container mx-auto px-6 h-16 flex items-center justify-between">
                        <Link to="/blog" className="flex items-center gap-2 text-gray-600 hover:text-primary-600 transition-colors group">
                            <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                            <span className="font-medium">Voltar ao Blog</span>
                        </Link>
                        <div className="hidden md:block font-bold text-gray-900 tracking-tight">Blog Portal</div>
                    </div>
                </header>

                <main className="pt-24 pb-20">
                    <article className="container mx-auto px-6 max-w-4xl">
                        <div className="flex flex-wrap items-center gap-6 mb-8 text-sm text-gray-500 font-medium">
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-primary-500" />
                                {format(new Date(post.publishedAt), "dd 'de' MMMM, yyyy", { locale: ptBR })}
                            </div>
                            <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-primary-500" />
                                {post.author?.fullName || 'Autor'}
                            </div>
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-primary-500" />
                                {post.views} visualizações
                            </div>
                        </div>

                        <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-gray-900 leading-tight mb-8">
                            {post.title}
                        </h1>

                        {post.summary && (
                            <div className="mb-12 p-8 bg-gray-50 border-l-4 border-primary-600 rounded-r-2xl">
                                <p className="text-xl md:text-2xl text-gray-700 font-medium leading-relaxed italic">
                                    {post.summary}
                                </p>
                            </div>
                        )}

                        <div className="prose prose-lg md:prose-xl max-w-none prose-primary">
                            <MarkdownViewer content={post.content} />
                        </div>

                        <footer className="mt-20 pt-10 border-t border-gray-100">
                           <div className="bg-gray-50 rounded-3xl p-8 flex items-center gap-6 border border-gray-100">
                               <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-bold text-xl shadow-inner">
                                   {(post.author?.fullName || 'A').charAt(0)}
                               </div>
                               <div>
                                   <div className="text-sm font-semibold text-primary-500 uppercase tracking-widest mb-1">Escrito por</div>
                                   <div className="text-2xl font-black text-gray-900">{post.author?.fullName || 'Autor'}</div>
                               </div>
                           </div>
                        </footer>
                    </article>
                </main>
            </div>
        );
    }

    // Posts Grid View
    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <section className="bg-white border-b border-gray-100 pt-32 pb-24 shadow-sm">
                <div className="container mx-auto px-6 text-center">
                    <h1 className="text-6xl md:text-8xl font-black text-gray-900 mb-8 tracking-tighter">
                        Nosso <span className="text-primary-600">Blog</span>
                    </h1>
                    <p className="text-xl text-gray-500 max-w-2xl mx-auto font-medium leading-relaxed">
                        Insights, novidades e histórias sobre como estamos transformando o futuro digital.
                    </p>
                </div>
            </section>

            <main className="container mx-auto px-6 py-24">
                {posts.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                        <div className="text-gray-200 text-8xl mb-6 font-black select-none uppercase tracking-widest">Vazio</div>
                        <p className="text-gray-400 text-xl font-medium">Aguarde novidades em breve.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                        {posts.map(p => (
                            <Link 
                                key={p.id} 
                                to={`/blog/${p.slug}`}
                                className="group bg-white rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-3 transition-all duration-500 overflow-hidden flex flex-col"
                            >
                                <div className="p-10 flex-1 flex flex-col">
                                    <div className="flex items-center gap-3 mb-6">
                                        <span className="text-[10px] font-black text-primary-600 uppercase tracking-[0.2em] px-4 py-1.5 bg-primary-50 rounded-full">
                                            Destaque
                                        </span>
                                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                            {format(new Date(p.publishedAt), 'dd MMM yyyy', { locale: ptBR })}
                                        </span>
                                    </div>
                                    <h2 className="text-2xl font-black text-gray-900 mb-6 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
                                        {p.title}
                                    </h2>
                                    {p.summary && (
                                        <p className="text-gray-500 leading-relaxed line-clamp-3 mb-8 font-medium">
                                            {p.summary}
                                        </p>
                                    )}
                                    <div className="flex items-center text-primary-600 font-black text-sm gap-2 mt-auto pt-6 border-t border-gray-50">
                                        CONTINUAR LENDO <ArrowRight className="w-4 h-4 group-hover:translate-x-3 transition-transform duration-300" />
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </main>

            <footer className="bg-white border-t border-gray-100 py-16">
                <div className="container mx-auto px-6 text-center">
                    <div className="font-bold text-gray-900 mb-4 tracking-tighter text-2xl uppercase">SquadForge<span className="text-primary-600">.</span></div>
                    <div className="text-gray-400 text-xs font-bold uppercase tracking-[0.3em]">
                        &copy; {new Date().getFullYear()} | Engineered with Precision
                    </div>
                </div>
            </footer>
        </div>
    );
};
