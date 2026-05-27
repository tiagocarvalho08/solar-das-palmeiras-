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
        const painsData = await this.analyticsService.getAuditPains(undefined, 1, 20); // Top 20 dores
        const oppsData = await this.analyticsService.getAuditOpportunities(undefined, 1, 20); // Top 20 oportunidades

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
                doc.y = headerY + 45;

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

                painsData.items.slice(0, 5).forEach(pain => { // Mostrar top 5 para caber bem
                    if (doc.y > 720) doc.addPage();
                    doc.rect(50, doc.y, 4, 30).fill(painColor); // Borda colorida
                    doc.fillColor(lightGray).rect(54, doc.y, 491, 30).fill(); // Fundo
                    
                    doc.fillColor(textColor).fontSize(10);
                    const yPos = doc.y + 8;
                    doc.font('Helvetica-Bold').text(`${pain.category}: `, 65, yPos, { continued: true });
                    doc.font('Helvetica').text(pain.description, { width: 470, height: 20 });
                    doc.moveDown(1);
                });
                
                doc.moveDown(1);

                // --- OPORTUNIDADES ---
                doc.fontSize(14).fillColor(oppColor).text('Oportunidades e Soluções Propostas');
                doc.moveDown(0.5);
                doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                doc.moveDown(0.5);

                oppsData.items.slice(0, 5).forEach(opp => {
                    if (doc.y > 720) doc.addPage();
                    doc.rect(50, doc.y, 4, 30).fill(oppColor); 
                    doc.fillColor(lightGray).rect(54, doc.y, 491, 30).fill();
                    
                    doc.fillColor(textColor).fontSize(10);
                    const yPos = doc.y + 8;
                    doc.font('Helvetica-Bold').text(`${opp.title}: `, 65, yPos, { continued: true });
                    doc.font('Helvetica').text(opp.description, { width: 470, height: 20, ellipsis: true });
                    doc.moveDown(1);
                });

                doc.moveDown(1);

                // --- MATRIZ ---
                if (doc.y > 600) doc.addPage();
                doc.fontSize(14).fillColor(primaryColor).text('Matriz de Impacto vs. Esforço (Top 5 Quick Wins / Estratégicas)');
                doc.moveDown(0.5);
                doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(1).strokeColor('#e2e8f0').stroke();
                doc.moveDown(0.5);

                // Tabela header
                const tableTop = doc.y;
                doc.rect(50, tableTop, 495, 20).fillAndStroke(lightGray, '#cbd5e1');
                doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(10);
                doc.text('Iniciativa', 55, tableTop + 5, { width: 200 });
                doc.text('Área', 260, tableTop + 5, { width: 100 });
                doc.text('Impacto', 370, tableTop + 5, { width: 60 });
                doc.text('Quadrante', 440, tableTop + 5, { width: 100 });
                
                doc.font('Helvetica');
                let rowY = tableTop + 20;

                const topMatrix = dashboardData.matrix.slice(0, 5);
                topMatrix.forEach(item => {
                    doc.rect(50, rowY, 495, 25).stroke('#cbd5e1');
                    doc.fillColor(textColor).fontSize(9);
                    
                    doc.text(item.title.substring(0, 45) + (item.title.length > 45 ? '...' : ''), 55, rowY + 7, { width: 200 });
                    doc.text(item.area || 'N/A', 260, rowY + 7, { width: 100 });
                    doc.text(item.potentialReturn.toString(), 370, rowY + 7, { width: 60 });
                    
                    // Definir cor do quadrante
                    if (item.quadrant === 'quick_win') doc.fillColor(oppColor).font('Helvetica-Bold');
                    else if (item.quadrant === 'aposta_estrategica') doc.fillColor('#eab308').font('Helvetica-Bold');
                    else doc.fillColor(painColor).font('Helvetica-Bold');
                    
                    doc.text(item.quadrant.replace('_', ' ').toUpperCase(), 440, rowY + 7, { width: 100 });
                    
                    doc.font('Helvetica');
                    rowY += 25;
                });

                // --- RESUMO DAS ENTREVISTAS ---
                const allInterviews = await this.analyticsService.getAllCompletedInterviews();
                if (allInterviews && allInterviews.length > 0) {
                    doc.addPage();
                    doc.fontSize(16).fillColor(primaryColor).font('Helvetica-Bold').text('Resumo das Entrevistas');
                    doc.moveDown(0.5);
                    doc.moveTo(50, doc.y).lineTo(545, doc.y).lineWidth(2).strokeColor(primaryColor).stroke();
                    doc.moveDown(1);

                    for (const inv of allInterviews) {
                        if (doc.y > 700) doc.addPage();
                        
                        doc.fontSize(12).fillColor('#1e293b').font('Helvetica-Bold').text(inv.interviewee_name || 'Entrevistado Anônimo', { continued: true });
                        doc.fontSize(10).fillColor('#64748b').font('Helvetica').text(` | ${inv.department || 'Área não informada'} | ${inv.role || 'Cargo não informado'}`);
                        doc.moveDown(0.5);

                        doc.fontSize(10).fillColor(textColor).font('Helvetica').text(inv.executive_summary || 'Resumo não disponível para esta entrevista.', { width: 495, align: 'justify' });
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
