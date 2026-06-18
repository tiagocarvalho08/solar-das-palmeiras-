import React, { useState, useRef, useEffect } from 'react';
import { aiAssessmentApi } from '../../api/aiAssessmentApi';
import { toast } from 'react-toastify';
import { TimerConfirmModal } from '../../../../core/ui';
import { Toggle } from '../../../../core/ui/Toggle';

export const AiAssessmentAdmin: React.FC = () => {
    const [downloading, setDownloading] = useState(false);
    const [importing, setImporting] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [confirmModalAction, setConfirmModalAction] = useState<'clear' | 'reprocess' | 'consolidate' | 'hardReset'>('clear');
    
    // Toggles state
    const [settings, setSettings] = useState({
        showMaturity: false,
        showJourneys: true,
        showKpiInterviews: true,
        showKpiAreas: true,
        showKpiPains: true,
        showKpiOpportunities: true,
        showKpiQuickWins: true,
        showKpiRoi: true,
        showKpiHoursSaved: true,
        showFinancialNumbers: true
    });
    
    const [savingSettings, setSavingSettings] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const data = await aiAssessmentApi.getSettings();
            setSettings({
                showMaturity: data.showMaturity,
                showJourneys: data.showJourneys !== false,
                showKpiInterviews: data.showKpiInterviews !== false,
                showKpiAreas: data.showKpiAreas !== false,
                showKpiPains: data.showKpiPains !== false,
                showKpiOpportunities: data.showKpiOpportunities !== false,
                showKpiQuickWins: data.showKpiQuickWins !== false,
                showKpiRoi: data.showKpiRoi !== false,
                showKpiHoursSaved: data.showKpiHoursSaved !== false,
                showFinancialNumbers: data.showFinancialNumbers !== false
            });
        } catch (error) {
            console.error('Erro ao carregar configurações:', error);
        }
    };

    const handleToggleSetting = async (key: string, checked: boolean) => {
        try {
            setSavingSettings(true);
            const newSettings = { ...settings, [key]: checked };
            await aiAssessmentApi.updateSettings(newSettings);
            setSettings(newSettings);
            toast.success('Configuração atualizada com sucesso no Dashboard.');
        } catch (error) {
            toast.error('Erro ao salvar configuração do dashboard.');
        } finally {
            setSavingSettings(false);
        }
    };

    const handleOpenConfirm = (action: 'clear' | 'reprocess' | 'consolidate' | 'hardReset') => {
        setConfirmModalAction(action);
        setIsConfirmModalOpen(true);
    };

    const handleConfirmAction = async () => {
        if (confirmModalAction === 'clear') {
            try {
                toast.info('Limpando dados em lote...', { autoClose: false, toastId: 'clear-toast' });
                const response = await aiAssessmentApi.clearAllData();
                toast.dismiss('clear-toast');
                toast.success(response.message || 'Dados limpos com sucesso.');
            } catch (error) {
                console.error(error);
                toast.dismiss('clear-toast');
                toast.error('Erro ao limpar dados.');
            }
        } else if (confirmModalAction === 'reprocess') {
            try {
                toast.info('Iniciando reprocessamento em lote...', { autoClose: false, toastId: 'reprocess-toast' });
                const response = await aiAssessmentApi.reprocessAllInterviews();
                toast.dismiss('reprocess-toast');
                toast.success(response.message || 'Reprocessamento iniciado.');
            } catch (error) {
                console.error(error);
                toast.dismiss('reprocess-toast');
                toast.error('Erro ao iniciar reprocessamento.');
            }
        } else if (confirmModalAction === 'consolidate') {
            try {
                toast.info('Consolidando entrevistas na IA. Isso pode demorar vários minutos...', { autoClose: false, toastId: 'consolidate-toast' });
                await aiAssessmentApi.consolidateReports();
                toast.dismiss('consolidate-toast');
                toast.success('Relatório Consolidado gerado com sucesso!');
            } catch (error) {
                console.error(error);
                toast.dismiss('consolidate-toast');
                toast.error('Erro ao consolidar relatórios.');
            }
        } else if (confirmModalAction === 'hardReset') {
            try {
                toast.info('Apagando todos os dados, entrevistas e conversas de forma definitiva...', { autoClose: false, toastId: 'hardreset-toast' });
                const response = await aiAssessmentApi.hardReset();
                toast.dismiss('hardreset-toast');
                toast.success(response.message || 'Hard Reset concluído com sucesso.');
            } catch (error) {
                console.error(error);
                toast.dismiss('hardreset-toast');
                toast.error('Erro ao realizar o Hard Reset.');
            }
        }
    };

    const handleDownloadMd = async () => {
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

            toast.success('Download (.MD) concluído com sucesso!');
        } catch (error) {
            console.error(error);
            toast.error('Erro ao exportar base MD.');
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadJson = async () => {
        try {
            setDownloading(true);
            const data = await aiAssessmentApi.exportJson();
            const jsonContent = JSON.stringify(data, null, 2);

            const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Backup_AI_Assessment_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            toast.success('Backup (.JSON) salvo com sucesso!');
        } catch (error) {
            console.error(error);
            toast.error('Erro ao exportar backup JSON.');
        } finally {
            setDownloading(false);
        }
    };

    const handleDownloadPdf = async () => {
        try {
            setDownloading(true);
            toast.info('Gerando relatório PDF, isso pode levar alguns segundos...', { autoClose: 3000 });
            const blob = await aiAssessmentApi.exportPdfReport();
            
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Relatorio_Executivo_AI_Assessment_${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            toast.success('Relatório (.PDF) gerado com sucesso!');
        } catch (error) {
            console.error(error);
            toast.error('Erro ao gerar relatório PDF.');
        } finally {
            setDownloading(false);
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (!file.name.endsWith('.json')) {
            toast.error('Apenas arquivos .JSON são aceitos.');
            return;
        }

        try {
            setImporting(true);
            toast.info('Importando chats e reprocessando os insights, aguarde...', { autoClose: false, toastId: 'import-toast' });
            
            const response = await aiAssessmentApi.importChats(file);
            
            toast.dismiss('import-toast');
            toast.success(response.message || 'Importação realizada com sucesso!');
            
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (error) {
            console.error(error);
            toast.dismiss('import-toast');
            toast.error('Erro ao importar arquivo. Verifique se o formato está correto.');
        } finally {
            setImporting(false);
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
                .file-drop-area {
                    border: 2px dashed #334155;
                    background: rgba(15, 23, 42, 0.5);
                    transition: all 0.2s ease;
                }
                .file-drop-area:hover, .file-drop-area.dragover {
                    border-color: #8b5cf6;
                    background: rgba(139, 92, 246, 0.05);
                }
                .glass-card .text-gray-900 { color: #f8fafc !important; }
                .glass-card .text-gray-500 { color: #94a3b8 !important; }
            `}</style>
            <div className="flex-grow overflow-y-auto p-10 relative">
                <div className="max-w-[1000px] mx-auto space-y-10">
                    <header>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] font-bold rounded-full border border-indigo-500/20 uppercase tracking-widest">Admin View</span>
                        </div>
                        <h1 className="text-4xl font-bold font-outfit text-white tracking-tight">Administração AI Assessment</h1>
                        <p className="text-slate-400 mt-2">Gerencie, importe e exporte os dados consolidados das entrevistas.</p>
                    </header>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                        
                        {/* IMPORT CARD */}
                        <div className="glass-card p-10 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-purple-500/10 border border-purple-500/20 rounded-full flex items-center justify-center text-purple-400 text-2xl mb-6">
                                <i className="fa-solid fa-file-import"></i>
                            </div>
                            <h2 className="text-2xl font-bold font-outfit text-white mb-2">Importar Chats</h2>
                            <p className="text-slate-400 text-sm max-w-sm mb-6">
                                Faça o upload de um arquivo de chats para recriar as entrevistas na base de dados (novos tokens serão gerados).
                            </p>
                            
                            <div 
                                className={`w-full file-drop-area rounded-xl p-6 mb-6 cursor-pointer flex flex-col items-center justify-center ${importing ? 'opacity-50 cursor-not-allowed' : ''}`}
                                onClick={() => !importing && fileInputRef.current?.click()}
                            >
                                <i className={`fa-solid ${importing ? 'fa-spinner fa-spin' : 'fa-cloud-arrow-up'} text-3xl text-slate-500 mb-2`}></i>
                                <span className="text-sm text-slate-400">{importing ? 'Importando...' : 'Arraste o arquivo ou clique para selecionar (Apenas .JSON)'}</span>
                                <input 
                                    type="file" 
                                    className="hidden" 
                                    accept=".json" 
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    disabled={importing}
                                />
                            </div>

                            <button 
                                disabled={importing}
                                onClick={() => fileInputRef.current?.click()}
                                className={`w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 uppercase tracking-wide text-sm ${importing ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <i className="fa-solid fa-upload"></i> Selecionar Arquivo
                            </button>
                        </div>

                        {/* EXPORT CARD */}
                        <div className="glass-card p-10 flex flex-col items-center text-center">
                            <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 text-2xl mb-6">
                                <i className="fa-solid fa-file-export"></i>
                            </div>
                            <h2 className="text-2xl font-bold font-outfit text-white mb-2">Exportar Relatórios</h2>
                            <p className="text-slate-400 text-sm max-w-sm mb-8">
                                Exporte a base de dados em formato bruto ou baixe um relatório executivo formatado com dores, oportunidades e matriz.
                            </p>
                            
                            <div className="flex flex-col w-full gap-4 mt-auto">
                                <button 
                                    disabled={downloading}
                                    onClick={handleDownloadJson}
                                    className={`w-full px-6 py-3 bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-slate-600 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 uppercase tracking-wide text-sm ${downloading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <i className="fa-solid fa-file-code text-indigo-400"></i> Backup Estruturado (.JSON)
                                </button>
                                
                                <button 
                                    disabled={downloading}
                                    onClick={handleDownloadMd}
                                    className={`w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 uppercase tracking-wide text-sm ${downloading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <i className="fa-solid fa-download"></i> Base Manual (.MD)
                                </button>
                                
                                <button 
                                    disabled={downloading}
                                    onClick={handleDownloadPdf}
                                    className={`w-full px-6 py-3 bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-slate-600 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 uppercase tracking-wide text-sm ${downloading ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <i className="fa-solid fa-file-pdf text-red-400"></i> Relatório Executivo (.PDF)
                                </button>
                            </div>
                        </div>

                        {/* PREFERENCES CONFIG CARD */}
                        <div className="glass-card p-10 flex flex-col items-center text-center md:col-span-2" style={{ borderColor: 'rgba(99, 102, 241, 0.2)' }}>
                            <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400 text-2xl mb-6">
                                <i className="fa-solid fa-gear"></i>
                            </div>
                            <h2 className="text-2xl font-bold font-outfit text-white mb-2">Preferências Globais do Dashboard</h2>
                            <p className="text-slate-400 text-sm max-w-lg mb-6">
                                Ative ou oculte módulos do painel corporativo conforme a estratégia de liberação de dados das lideranças operacionais.
                            </p>
                            
                            <div className="w-full max-w-lg bg-slate-900/50 border border-slate-800 p-6 rounded-2xl space-y-4">
                                <Toggle 
                                    label="Exibir Maturidade em IA no Dashboard" 
                                    description="Se desativado, o painel de maturidade em IA ficará oculto."
                                    checked={settings.showMaturity} 
                                    onChange={(checked) => handleToggleSetting('showMaturity', checked)}
                                    disabled={savingSettings}
                                />
                                <Toggle 
                                    label="Exibir Jornadas Operacionais" 
                                    description="Se desativado, a seção de jornadas operacionais não será mostrada no dashboard."
                                    checked={settings.showJourneys} 
                                    onChange={(checked) => handleToggleSetting('showJourneys', checked)}
                                    disabled={savingSettings}
                                />
                                
                                <Toggle 
                                    label="Exibir Dados Financeiros e Métricas" 
                                    description="Se desativado, oculta cálculos de ROI, Payback, Horas e Custos das Oportunidades."
                                    checked={settings.showFinancialNumbers} 
                                    onChange={(checked) => handleToggleSetting('showFinancialNumbers', checked)}
                                    disabled={savingSettings}
                                />
                                
                                <div className="pt-4 mt-4 border-t border-slate-800">
                                    <h4 className="text-sm font-bold text-slate-300 mb-3">Visibilidade dos KPIs</h4>
                                    <div className="space-y-3">
                                        <Toggle label="Indicador: Entrevistas" checked={settings.showKpiInterviews} onChange={(c) => handleToggleSetting('showKpiInterviews', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: Áreas" checked={settings.showKpiAreas} onChange={(c) => handleToggleSetting('showKpiAreas', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: Dores" checked={settings.showKpiPains} onChange={(c) => handleToggleSetting('showKpiPains', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: Oportunidades" checked={settings.showKpiOpportunities} onChange={(c) => handleToggleSetting('showKpiOpportunities', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: Quick Wins" checked={settings.showKpiQuickWins} onChange={(c) => handleToggleSetting('showKpiQuickWins', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: ROI Estimado" checked={settings.showKpiRoi} onChange={(c) => handleToggleSetting('showKpiRoi', c)} disabled={savingSettings} />
                                        <Toggle label="Indicador: Horas Salvas" checked={settings.showKpiHoursSaved} onChange={(c) => handleToggleSetting('showKpiHoursSaved', c)} disabled={savingSettings} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* BATCH CARD */}
                        <div className="glass-card p-10 flex flex-col items-center text-center md:col-span-2">
                            <div className="w-16 h-16 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center text-red-400 text-2xl mb-6">
                                <i className="fa-solid fa-triangle-exclamation"></i>
                            </div>
                            <h2 className="text-2xl font-bold font-outfit text-white mb-2">Operações em Lote</h2>
                            <p className="text-slate-400 text-sm max-w-lg mb-8">
                                Apague todos os resumos e dados processados mantendo apenas o histórico bruto, ou reprocesse todas as entrevistas. Ações irreversíveis.
                            </p>
                            
                            <div className="flex flex-row w-full gap-4 mt-auto">
                                <button 
                                    onClick={() => handleOpenConfirm('clear')}
                                    className="w-full px-6 py-3 bg-red-600/10 hover:bg-red-600/20 text-red-500 border border-red-500/30 font-bold rounded-xl transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-sm"
                                >
                                    <i className="fa-solid fa-trash-can"></i> Apagar
                                </button>
                                
                                <button 
                                    onClick={() => handleOpenConfirm('reprocess')}
                                    className="w-full px-6 py-3 bg-amber-600/10 hover:bg-amber-600/20 text-amber-500 border border-amber-500/30 font-bold rounded-xl transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-sm"
                                >
                                    <i className="fa-solid fa-rotate-right"></i> Reprocessar
                                </button>

                                <button 
                                    onClick={() => handleOpenConfirm('hardReset')}
                                    className="w-full px-6 py-3 bg-red-800/20 hover:bg-red-800/40 text-red-400 border border-red-800/50 font-bold rounded-xl transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-sm shadow-lg shadow-red-900/20"
                                >
                                    <i className="fa-solid fa-skull-crossbones"></i> Apagar Tudo!
                                </button>

                                <button 
                                    onClick={() => handleOpenConfirm('consolidate')}
                                    className="w-full px-6 py-3 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-500 border border-emerald-500/30 font-bold rounded-xl transition-all flex items-center justify-center gap-2 uppercase tracking-wide text-sm shadow-lg shadow-emerald-500/20"
                                >
                                    <i className="fa-solid fa-wand-magic-sparkles"></i> Gerar Consolidado
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            <TimerConfirmModal
                isOpen={isConfirmModalOpen}
                title={confirmModalAction === 'clear' ? 'Apagar Todos os Resumos?' : confirmModalAction === 'reprocess' ? 'Reprocessar Entrevistas?' : confirmModalAction === 'hardReset' ? 'Hard Reset Definitivo?' : 'Gerar Relatório Consolidado?'}
                description={confirmModalAction === 'clear' 
                    ? 'Você está prestes a apagar todos os dados estruturados extraídos pela IA, mantendo apenas os históricos brutos de chat. Esta ação afeta todos os relatórios.'
                    : confirmModalAction === 'reprocess' 
                    ? 'Você enviará todas as entrevistas para a IA novamente. Esta ação consome tokens e pode demorar vários minutos.'
                    : confirmModalAction === 'hardReset'
                    ? 'AVISO DE EMERGÊNCIA: Você está prestes a apagar ABSOLUTAMENTE TUDO. Isso inclui todos os chats, entrevistas, participantes, e-mails, consolidados e relatórios. O sistema voltará ao estado virgem inicial. NÃO HÁ VOLTA!'
                    : 'A IA irá cruzar e aglutinar todas as dores e oportunidades das entrevistas ativas, gerando o Relatório Consolidado final.'}
                actionType={confirmModalAction === 'clear' || confirmModalAction === 'hardReset' ? 'danger' : confirmModalAction === 'reprocess' ? 'warning' : undefined}
                seconds={confirmModalAction === 'consolidate' ? 5 : 10}
                onConfirm={handleConfirmAction}
                onCancel={() => setIsConfirmModalOpen(false)}
            />
        </div>
    );
};
