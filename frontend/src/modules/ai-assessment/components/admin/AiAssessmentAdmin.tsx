import React, { useState } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';
import { toast } from 'react-toastify';

export const AiAssessmentAdmin: React.FC = () => {
    const [downloading, setDownloading] = useState(false);

    const handleDownload = async () => {
        try {
            setDownloading(true);
            const data = await aiAssessmentApi.exportInterviews();
            const mdContent = data.content || data;

            const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Entrevistas_AI_Assessment_${new Date().toISOString().split('T')[0]}.md`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            toast.success('Download iniciado com sucesso!');
        } catch (error) {
            console.error(error);
            toast.error('Erro ao exportar base de dados.');
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div className="h-screen w-full flex overflow-hidden bg-[#020617] text-slate-200 font-sans">
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;600;700&display=swap');
                .font-outfit { font-family: 'Outfit', sans-serif; }
                .glass-card {
                    background: #0f172a; border: 1px solid #1e293b; border-radius: 20px;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                }
                .glass-card:hover { border-color: #6366f1; transform: translateY(-4px); box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.2); }
            `}</style>
            <div className="flex-grow overflow-y-auto p-10 relative">
                <div className="max-w-[1000px] mx-auto space-y-10">
                    <header>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-full border border-indigo-500/20 uppercase tracking-widest">Admin View</span>
                        </div>
                        <h1 className="text-4xl font-bold font-outfit text-white tracking-tight">Administração AI Assessment</h1>
                        <p className="text-slate-400 mt-2">Gerencie e exporte os dados consolidados das entrevistas.</p>
                    </header>

                    <div className="glass-card p-10 flex flex-col items-center justify-center text-center mt-12">
                        <div className="w-20 h-20 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 text-3xl mb-6">
                            <i className="fa-solid fa-file-arrow-down"></i>
                        </div>
                        <h2 className="text-2xl font-bold font-outfit text-white mb-2">Exportar Base Completa</h2>
                        <p className="text-slate-400 text-sm max-w-md mb-8">
                            Faça o download de um arquivo Markdown (.md) contendo todas as entrevistas realizadas, com nome, área, e-mail e o chat completo de cada participante.
                        </p>
                        <button 
                            disabled={downloading}
                            onClick={handleDownload} 
                            className={`px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 uppercase tracking-wide text-sm ${downloading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <i className={`fa-solid ${downloading ? 'fa-spinner fa-spin' : 'fa-download'}`}></i>
                            {downloading ? 'Processando...' : 'Baixar Relatório (.md)'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
