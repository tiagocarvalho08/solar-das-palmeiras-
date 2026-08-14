import { Injectable, Logger } from '@nestjs/common';
import PDFDocument = require('pdfkit');
import { AiAssessmentAnalyticsService } from './ai-assessment-analytics.service';

@Injectable()
export class AiAssessmentPdfService {
    private readonly logger = new Logger(AiAssessmentPdfService.name);

    constructor(private readonly analyticsService: AiAssessmentAnalyticsService) {}

    async generateExecutiveReportPdf(): Promise<Buffer> {
        this.logger.log('Gerando PDF Executivo');
        
        // Coleta de dados
        const dashboardData = await this.analyticsService.getDashboardData();
        const painsData = await this.analyticsService.getAuditPains(undefined, 1, 100); 
        const oppsData = await this.analyticsService.getAuditOpportunities(undefined, 1, 100); 

        return new Promise(async (resolve, reject) => {
            try {
                // Configuração do PDFKit: Folha A4 com margens de 2cm (aprox 56.69 pts)
                const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
                const buffers: Buffer[] = [];

                doc.on('data', buffers.push.bind(buffers));
                doc.on('end', () => {
                    const pdfData = Buffer.concat(buffers);
                    resolve(pdfData);
                });

                // Cores padrão
                const primaryColor = '#4F46E5';
                const painColor = '#f43f5e';
                const oppColor = '#10b981';
                const textColor = '#334155';
                const lightGray = '#f1f5f9';

                // --- HEADER ---
                const headerY = 50;
                doc.fontSize(20).fillColor('#1e293b').text('Relatório Executivo AI Assessment', 50, headerY);
                doc.fontSize(10).fillColor('#64748b').text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 50, headerY + 5, { align: 'right', width: 495 });
                
                doc.fontSize(12).fillColor('#64748b').text('Consolidação Estratégica', 50, headerY + 25);
                
                // Ajustar Y para o separador
                doc.y += 20; // Espaçamento pós linha

                // Linha separadora
                doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(2).strokeColor(primaryColor).stroke();
                doc.y += 20; // Espaçamento pós linha

                // --- KPIs RESUMO ---
                const startY = doc.y;
                doc.rect(50, startY, 150, 60).fillAndStroke(lightGray, '#cbd5e1');
                doc.rect(220, startY, 150, 60).fillAndStroke(lightGray, '#cbd5e1');
                doc.rect(390, startY, 155, 60).fillAndStroke(lightGray, '#cbd5e1');

                // Textos dos KPIs
                doc.fontSize(20).fillColor(primaryColor).text(dashboardData.kpis.totalCompletedInterviews.toString(), 50, startY + 15, { width: 150, align: 'center' });
                doc.fontSize(9).fillColor('#64748b').text('ENTREVISTAS ANALISADAS', 50, startY + 40, { width: 150, align: 'center' });

                doc.fontSize(20).fillColor(painColor).text(dashboardData.kpis.totalPains.toString(), 220, startY + 15, { width: 150, align: 'center' });
                doc.fontSize(9).fillColor('#64748b').text('DORES IDENTIFICADAS', 220, startY + 40, { width: 150, align: 'center' });

                doc.fontSize(20).fillColor(oppColor).text(dashboardData.kpis.totalOpportunities.toString(), 390, startY + 15, { width: 155, align: 'center' });
                doc.fontSize(9).fillColor('#64748b').text('OPORTUNIDADES', 390, startY + 40, { width: 155, align: 'center' });

                doc.moveDown(4);

                // --- DORES (PAINS) ---
                doc.fontSize(14).fillColor(painColor).text('Principais Dores (Pains)');
                doc.moveDown(0.5);
                doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                doc.moveDown(0.5);

                painsData.items.forEach(pain => { 
                    const textContent = `${pain.category}: ${pain.description}`;
                    const extraInfo1 = `Impacto: ${pain.impact}/5 | Freq: ${pain.frequency}/5 | Desperdício: ${pain.lostTimeHoursMonth}h/mês | Emoção: ${pain.detectedEmotion} | Outras áreas: ${pain.involvesOtherAreas ? 'Sim' : 'Não'}`;
                    const extraInfo2 = `Causa Raiz: ${pain.suspectedRootCause} | ID Canônico: ${pain.canonicalPainId || 'N/A'}`;
                    const evidenceInfo = `Citação: "${pain.evidenceQuote || 'N/A'}"`;
                    const reporterInfo = `Relatado por: ${pain.participantName} (${pain.area}) - ${pain.role}`;
                    
                    doc.font('Helvetica-Bold').fontSize(10);
                    // Vamos calcular altura separadamente para garantir
                    let totalHeight = doc.font('Helvetica').fontSize(10).heightOfString(textContent, { width: 470 });
                    totalHeight += doc.heightOfString(extraInfo1, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(extraInfo2, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(evidenceInfo, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(reporterInfo, { width: 470 }) + 10;
                    
                    const boxHeight = totalHeight + 16;

                    if (doc.y + boxHeight > 750) doc.addPage();
                    const currentY = doc.y;

                    doc.rect(50, currentY, 4, boxHeight).fill(painColor); 
                    doc.fillColor(lightGray).rect(54, currentY, 491, boxHeight).fill(); 
                    
                    doc.fillColor(textColor).fontSize(10);
                    doc.font('Helvetica-Bold').text(`${pain.category.replace(/_/g, ' ').toUpperCase()}: `, 65, currentY + 8, { continued: true });
                    doc.font('Helvetica').text(pain.description, { width: 470 });
                    
                    doc.font('Helvetica-Bold').text('Métricas: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(extraInfo1, { width: 470 });
                    
                    doc.font('Helvetica-Bold').text('Causa Raiz: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(pain.suspectedRootCause, { width: 470 });
                    
                    doc.font('Helvetica-Bold').text('Evidência: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(pain.evidenceQuote || 'N/A', { width: 470 });
                    
                    doc.fillColor('#64748b').fontSize(8);
                    doc.font('Helvetica-Bold').text('Relatado por: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(`${pain.participantName} (${pain.area}) - ${pain.role}`, { width: 470 });
                    
                    doc.y = currentY + boxHeight + 15; 
                });
                
                doc.moveDown(1);

                // --- OPORTUNIDADES ---
                doc.fontSize(14).fillColor(oppColor).text('Oportunidades e Soluções Propostas');
                doc.moveDown(0.5);
                doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                doc.moveDown(0.5);

                oppsData.items.forEach(opp => {
                    const textContent = `${opp.title}: ${opp.description}`;
                    const metrics1 = `Tipo IA: ${opp.aiType} | Impacto: ${opp.estimatedImpact}/5 | Complexidade: ${opp.executionComplexity}/5 | Viabilidade: ${opp.viability}`;
                    const metrics2 = `Economia: ${opp.monthlyHoursSaving}h/mês | Ganho (R$): ${opp.estimatedFinancialGain} | Prioridade: ${opp.priority} | Confiança IA: ${opp.aiConfidence}%`;
                    const recommendation = `Recomendação: ${opp.implementationRecommendation}`;
                    const reporterInfo = `Relacionado a: ${opp.participantName} (${opp.area}) - ${opp.role}`;
                    
                    doc.font('Helvetica-Bold').fontSize(10);
                    let totalHeight = doc.font('Helvetica').fontSize(10).heightOfString(textContent, { width: 470 });
                    totalHeight += doc.heightOfString(metrics1, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(metrics2, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(recommendation, { width: 470 }) + 10;
                    totalHeight += doc.heightOfString(reporterInfo, { width: 470 }) + 10;
                    
                    const boxHeight = totalHeight + 16;

                    if (doc.y + boxHeight > 750) doc.addPage();
                    const currentY = doc.y;

                    doc.rect(50, currentY, 4, boxHeight).fill(oppColor); 
                    doc.fillColor(lightGray).rect(54, currentY, 491, boxHeight).fill();
                    
                    doc.fillColor(textColor).fontSize(10);
                    doc.font('Helvetica-Bold').text(`${opp.title}: `, 65, currentY + 8, { continued: true });
                    doc.font('Helvetica').text(opp.description, { width: 470 });
                    
                    doc.font('Helvetica-Bold').text('Métricas 1: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(metrics1, { width: 470 });
                    
                    doc.font('Helvetica-Bold').text('Métricas 2: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(metrics2, { width: 470 });

                    doc.font('Helvetica-Bold').text('Recomendação: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(opp.implementationRecommendation, { width: 470 });

                    doc.fillColor('#64748b').fontSize(8);
                    doc.font('Helvetica-Bold').text('Relacionado a: ', 65, doc.y + 4, { continued: true });
                    doc.font('Helvetica').text(`${opp.participantName} (${opp.area}) - ${opp.role}`, { width: 470 });
                    
                    doc.y = currentY + boxHeight + 15;
                });

                doc.y += 10;
                
                // --- FRICÇÕES INTERSETORIAIS ---
                if (dashboardData.friction && dashboardData.friction.length > 0) {
                    if (doc.y > 650) doc.addPage();
                    doc.fontSize(14).fillColor('#f59e0b').text('Fricções e Gargalos Intersetoriais');
                    doc.moveDown(0.5);
                    doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                    doc.moveDown(0.5);

                    dashboardData.friction.forEach(fric => {
                        const titleText = `${fric.sourceArea} <-> ${fric.targetArea} (Nível: ${fric.level})`;
                        const textContent = fric.description || 'Fricção operacional identificada entre as áreas.';
                        const textHeight = doc.font('Helvetica').fontSize(10).heightOfString(textContent, { width: 470 });
                        const boxHeight = textHeight + 25; // mais espaço pelo titulo e padding

                        if (doc.y + boxHeight > 750) doc.addPage();
                        const currentY = doc.y;

                        doc.rect(50, currentY, 4, boxHeight).fill('#f59e0b'); 
                        doc.fillColor(lightGray).rect(54, currentY, 491, boxHeight).fill();
                        
                        doc.fillColor(textColor).fontSize(10);
                        doc.font('Helvetica-Bold').text(titleText, 65, currentY + 8);
                        doc.font('Helvetica').text(textContent, 65, currentY + 22, { width: 470 });
                        doc.y = currentY + boxHeight + 15;
                    });
                    
                    doc.y += 10;
                }

                // A tabela da Matriz foi removida a pedido do usuário.

                // --- DETALHAMENTO DE OPORTUNIDADES CONSOLIDADAS ---
                const allMatrix = dashboardData.matrix;
                if (allMatrix.length > 0 && allMatrix.some(item => item.details)) {
                    doc.addPage();
                    doc.fontSize(16).fillColor(primaryColor).text('Detalhamento de Oportunidades Estratégicas');
                    doc.moveDown(0.5);
                    doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                    doc.moveDown(1);

                    allMatrix.filter(item => item.details).forEach(item => {
                        if (doc.y > 650) doc.addPage();
                        
                        doc.fontSize(14).fillColor('#1e293b').font('Helvetica-Bold').text(item.title);
                        doc.fontSize(10).fillColor('#64748b').font('Helvetica').text(`Quadrante: ${item.quadrant.replace('_', ' ').toUpperCase()} | Impacto: ${item.potentialReturn} | Complexidade: ${item.complexity}`);
                        doc.moveDown(0.5);

                        const d = item.details;
                        if (!d) return;
                        
                        // KPIs rápidos
                        doc.font('Helvetica-Bold').fillColor(primaryColor).text(`ROI (12m): `, { continued: true });
                        doc.font('Helvetica').fillColor(textColor).text(`${d.roi_12_months_percent || 'N/A'}% | `, { continued: true });
                        doc.font('Helvetica-Bold').fillColor(primaryColor).text(`Payback: `, { continued: true });
                        doc.font('Helvetica').fillColor(textColor).text(`${d.payback_months || 'N/A'} meses | `, { continued: true });
                        doc.font('Helvetica-Bold').fillColor(primaryColor).text(`Esforço MVP: `, { continued: true });
                        doc.font('Helvetica').fillColor(textColor).text(`${d.estimate_mvp_weeks || 'N/A'} sem. | `, { continued: true });
                        doc.font('Helvetica-Bold').fillColor(primaryColor).text(`Custo: `, { continued: true });
                        doc.font('Helvetica').fillColor(textColor).text(d.development_cost_range && d.development_cost_range.length === 2 ? `R$ ${d.development_cost_range[0]}k - ${d.development_cost_range[1]}k` : 'N/A');
                        
                        doc.moveDown(0.5);

                        if (d.problem_solved) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Problema Resolvido:');
                            doc.font('Helvetica').fillColor(textColor).text(d.problem_solved, { width: 495, align: 'justify' });
                            doc.moveDown(0.5);
                        }
                        
                        if (d.core_value) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Solução e Valor Core:');
                            doc.font('Helvetica').fillColor(textColor).text(d.core_value, { width: 495, align: 'justify' });
                            doc.moveDown(0.5);
                        }

                        if (d.mvp_description) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('MVP Proposto:');
                            doc.font('Helvetica').fillColor(textColor).text(d.mvp_description, { width: 495, align: 'justify' });
                            doc.moveDown(0.5);
                        }

                        if (d.prerequisites && Array.isArray(d.prerequisites) && d.prerequisites.length > 0) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Pré-requisitos Técnicos:');
                            d.prerequisites.forEach((req: any) => {
                                const text = typeof req === 'string' ? req : req.description || req.name || JSON.stringify(req);
                                doc.font('Helvetica').fillColor(textColor).text(`• ${text}`, { width: 495, align: 'justify' });
                            });
                            doc.moveDown(0.5);
                        }

                        if (d.risks && Array.isArray(d.risks) && d.risks.length > 0) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Riscos Mapeados:');
                            d.risks.forEach((risk: any) => {
                                const text = typeof risk === 'string' ? risk : risk.description || risk.risk || JSON.stringify(risk);
                                doc.font('Helvetica').fillColor(textColor).text(`• ${text}`, { width: 495, align: 'justify' });
                            });
                            doc.moveDown(0.5);
                        }

                        if (d.required_profiles && Array.isArray(d.required_profiles) && d.required_profiles.length > 0) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Perfis Necessários:');
                            const profiles = d.required_profiles.map((prof: any) => {
                                return typeof prof === 'string' ? prof : (prof.profile || prof.role || JSON.stringify(prof));
                            }).join(', ');
                            doc.font('Helvetica').fillColor(textColor).text(profiles, { width: 495, align: 'justify' });
                            doc.moveDown(0.5);
                        }

                        if (d.estimate_justification) {
                            doc.font('Helvetica-Bold').fillColor('#1e293b').text('Justificativa:');
                            doc.font('Helvetica').fillColor(textColor).text(`"${d.estimate_justification}"`, { width: 495, align: 'justify' });
                            doc.moveDown(0.5);
                        }

                        doc.moveDown(1);
                        doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                        doc.moveDown(1);
                    });
                }

                // --- RESUMO DAS ENTREVISTAS ---
                const allInterviews = await this.analyticsService.getAllCompletedInterviews();
                if (allInterviews && allInterviews.length > 0) {
                    doc.addPage();
                    doc.fontSize(16).fillColor(primaryColor).font('Helvetica-Bold').text('Resumo das Entrevistas');
                    doc.moveDown(0.5);
                    doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(2).strokeColor(primaryColor).stroke();
                    doc.moveDown(1);

                    for (const inv of allInterviews) {
                        const summaryText = inv.executive_summary || 'Resumo não disponível para esta entrevista.';
                        let boxHeight = 40 + doc.font('Helvetica').fontSize(10).heightOfString(summaryText, { width: 495 });
                        boxHeight += 40; 
                        
                        if (doc.y + boxHeight > 750) doc.addPage();
                        
                        doc.fontSize(12).fillColor('#1e293b').font('Helvetica-Bold').text(inv.interviewee_name || 'Entrevistado Anônimo', { continued: true });
                        doc.fontSize(10).fillColor('#64748b').font('Helvetica').text(` | ${inv.department || 'Área não informada'} | ${inv.role || 'Cargo não informado'}`);
                        doc.moveDown(0.5);

                        doc.fontSize(10).fillColor(textColor).font('Helvetica').text(summaryText, { width: 495, align: 'justify' });
                        doc.moveDown(0.5);
                        
                        const metricsLine1 = `Sentimento Geral: ${inv.general_sentiment || 'N/A'} | Duração: ${inv.interview_duration_min || 0} min | Índice Sobrecarga: ${inv.overload_index || 0}/10`;
                        const metricsLine2 = `Índice Retrabalho: ${inv.rework_index || 0}/10 | Índice Dependência: ${inv.dependency_index || 0}/10 | Índice Maturidade IA: ${inv.ai_maturity_index || 0}/10`;
                        
                        doc.fontSize(9).fillColor(primaryColor).font('Helvetica-Bold').text(metricsLine1);
                        doc.text(metricsLine2);
                        
                        doc.moveDown(1);
                        doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                        doc.y += 15;
                    }
                }

                // Footer for all pages
                const pages = doc.bufferedPageRange();
                for (let i = 0; i < pages.count; i++) {
                    doc.switchToPage(i);
                    doc.fontSize(8).fillColor('#94a3b8').text('Confidencial - Uso Interno Apenas', 50, 780, { lineBreak: false });
                }
                
                // Finaliza
                doc.end();
            } catch (error) {
                this.logger.error('Erro ao gerar PDF', error.message);
                reject(error);
            }
        });
    }
}
