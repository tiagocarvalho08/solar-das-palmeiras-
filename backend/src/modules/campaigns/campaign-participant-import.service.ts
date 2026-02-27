import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';
import { CampaignGoal } from './entities/campaign-goal.entity';
import { Campaign } from './campaign.entity';
import { ConfirmationStatus } from './entities/campaign-goal.entity';
import { v4 as uuidv4 } from 'uuid';
import { AuditService } from '../audit/audit.service';
import { CampaignGoalImport } from './entities/campaign-goal-import.entity';
import { GoalType } from './enums/goal-type.enum';

interface ParsedParticipantRow {
    code: string;
    name: string;
    email: string;
    phone?: string;
    unitCode: string;
    cep?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
}

@Injectable()
export class CampaignParticipantImportService {
    private readonly logger = new Logger(CampaignParticipantImportService.name);

    constructor(
        @InjectRepository(CampaignGoal)
        private readonly goalRepository: Repository<CampaignGoal>,
        @InjectRepository(CampaignGoalImport)
        private readonly importRepository: Repository<CampaignGoalImport>,
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,
        private readonly httpService: HttpService,
        private readonly auditService: AuditService,
    ) { }

    async import(
        campaignId: string,
        file: Express.Multer.File,
        user: { id: string; name?: string },
        authToken: string,
    ) {
        const campaign = await this.campaignRepository.findOne({ where: { id: campaignId } });
        if (!campaign) throw new NotFoundException('Campanha não encontrada.');

        const rows = this.parseFile(file);
        if (rows.length === 0) throw new BadRequestException('Arquivo vazio.');

        // Criar lote de importação especial para Participantes
        const goalImport = this.importRepository.create({
            campaignId,
            groupType: 'PARTICIPANTES',
            goalType: GoalType.FATURAMENTO, // Tipo base para inicialização
            version: await this.getNextVersion(campaignId),
            fileName: file.originalname,
            totalRecords: rows.length,
            isActive: true, // Mantemos ativo para monitoramento e vínculo
            importedById: user.id,
            importedByName: user.name || 'Sistema',
        });

        const savedImport = await this.importRepository.save(goalImport);

        // Processamento em lote
        const results: any[] = [];
        for (const row of rows) {
            try {
                const processResult = await this.processParticipant(row, campaignId, savedImport.id, authToken);
                results.push({ code: row.code, ...processResult });
            } catch (err) {
                this.logger.error(`Erro ao processar participante ${row.code}: ${err.message}`);
                results.push({ code: row.code, status: 'ERROR', message: err.message });
            }
        }

        // Auditoria
        await this.auditService.registerEvent({
            operation: 'CAMPAIGN_PARTICIPANTS_IMPORTED',
            moduleName: 'campaigns',
            user: { id: user.id },
            detail: {
                campaignId,
                importId: savedImport.id,
                totalRecords: rows.length,
                successCount: results.filter(r => r.status === 'SUCCESS').length,
                errorCount: results.filter(r => r.status === 'ERROR').length,
            },
        });

        return {
            importId: savedImport.id,
            summary: {
                total: rows.length,
                success: results.filter(r => r.status === 'SUCCESS').length,
                error: results.filter(r => r.status === 'ERROR').length,
            },
            details: results
        };
    }

    private parseFile(file: Express.Multer.File): ParsedParticipantRow[] {
        const extension = file.originalname.split('.').pop()?.toLowerCase();

        if (extension === 'csv') {
            return this.parseCsv(file.buffer);
        }

        const workbook = XLSX.read(file.buffer, { type: 'buffer' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        if (data.length < 2) return [];

        const rows: ParsedParticipantRow[] = [];
        for (let i = 1; i < data.length; i++) {
            const cols = data[i];
            if (!cols || cols.length < 3) continue;

            rows.push({
                code: String(cols[0] || '').trim(),
                name: String(cols[1] || '').trim(),
                email: String(cols[2] || '').trim(),
                phone: cols[3] ? String(cols[3]).trim() : undefined,
                unitCode: String(cols[4] || '').trim(),
                cep: cols[5] ? String(cols[5]).trim() : undefined,
                logradouro: cols[6] ? String(cols[6]).trim() : undefined,
                numero: cols[7] ? String(cols[7]).trim() : undefined,
                complemento: cols[8] ? String(cols[8]).trim() : undefined,
                bairro: cols[9] ? String(cols[9]).trim() : undefined,
                cidade: cols[10] ? String(cols[10]).trim() : undefined,
                estado: cols[11] ? String(cols[11]).trim() : undefined,
            });
        }
        return rows;
    }

    private parseCsv(buffer: Buffer): ParsedParticipantRow[] {
        const content = buffer.toString('utf-8');
        const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);

        if (lines.length < 2) return [];

        const rows: ParsedParticipantRow[] = [];
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(';').map((c) => c.trim());
            if (cols.length < 3) continue;

            rows.push({
                code: cols[0],
                name: cols[1],
                email: cols[2],
                phone: cols[3] || undefined,
                unitCode: cols[4],
                cep: cols[5] || undefined,
                logradouro: cols[6] || undefined,
                numero: cols[7] || undefined,
                complemento: cols[8] || undefined,
                bairro: cols[9] || undefined,
                cidade: cols[10] || undefined,
                estado: cols[11] || undefined,
            });
        }
        return rows;
    }

    private async processParticipant(row: ParsedParticipantRow, campaignId: string, importId: string, token: string) {
        let userId: string | undefined;
        let observations: string | undefined;
        let status = ConfirmationStatus.PENDENTE;

        try {
            // 1. Validar Unidade antes de qualquer coisa
            const unit = await this.findUnitByCode(row.unitCode, token);
            if (!unit) {
                status = ConfirmationStatus.ERRO_IMPORTACAO;
                observations = `Unidade não encontrada: ${row.unitCode}`;
            } else {
                // 2. Resolver/Criar Usuário via API HTTP (já passa unitId para criação)
                userId = await this.resolveOrCreateUser(row, unit.id, token);
            }
        } catch (err: any) {
            let errorMsg = err.message;
            if (err.response?.data) {
                const detailedError = typeof err.response.data === 'string'
                    ? err.response.data
                    : JSON.stringify(err.response.data);
                errorMsg = `Erro API (${err.response.status}): ${detailedError}`;
            }
            this.logger.error(`Erro ao processar linha ${row.code}: ${errorMsg}`);
            status = ConfirmationStatus.ERRO_IMPORTACAO;
            observations = errorMsg.substring(0, 255); // Limitar tamanho da coluna
        }
        // 3. Cancelar goals anteriores do mesmo participante na mesma campanha
        await this.goalRepository.createQueryBuilder()
            .update(CampaignGoal)
            .set({
                confirmationStatus: ConfirmationStatus.CANCELADO,
                observations: 'Substituído por nova importação'
            })
            .where('participant_code = :code', { code: row.code })
            .andWhere(`import_id IN (SELECT id FROM campaigns_goal_imports WHERE campaign_id = :campaignId)`, { campaignId })
            .execute();

        // 4. Criar CampaignGoal com Token de Confirmação (mesmo se houver erro, para monitoramento)
        const participantGoal = this.goalRepository.create({
            importId,
            participantCode: row.code,
            participantName: row.name,
            email: row.email,
            phoneNumber: row.phone,
            userId,
            confirmationStatus: status,
            confirmationToken: status === ConfirmationStatus.PENDENTE ? uuidv4() : undefined,
            observations,
            groupName: 'Participantes',
            score: '0',
        });

        const savedGoal = await this.goalRepository.save(participantGoal);

        // 5. Disparar E-mail se estiver PENDENTE
        if (status === ConfirmationStatus.PENDENTE && row.email) {
            const emailError = await this.sendConfirmationEmail(savedGoal, row.email, token);
            if (emailError) {
                savedGoal.observations = `Falha no envio do e-mail: ${emailError}`.substring(0, 255);
                await this.goalRepository.save(savedGoal);
            }
        }

        return { userId, goalId: savedGoal.id, status };
    }

    async resendEmail(goalId: string, token: string) {
        const goal = await this.goalRepository.findOne({ where: { id: goalId } });
        if (!goal) throw new NotFoundException('Participante não encontrado.');
        if (!goal.email) throw new BadRequestException('Participante não possui e-mail.');
        if (goal.confirmationStatus !== ConfirmationStatus.PENDENTE) {
            throw new BadRequestException('Apenas convites pendentes podem ser reenviados.');
        }

        await this.sendConfirmationEmail(goal, goal.email, token);
        return { success: true };
    }

    private async sendConfirmationEmail(participant: CampaignGoal, email: string, token: string): Promise<string | null> {
        if (!email) return null;

        const baseURL = process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000';
        const frontendURL = process.env.FRONTEND_URL || 'http://localhost:5173';
        const confirmationLink = `${frontendURL}/campaign/confirm/${participant.confirmationToken}`;

        try {
            await firstValueFrom(this.httpService.post(`${baseURL}/api/v1/email/send`, {
                to: email,
                subject: `Confirmação de Dados - Campanha`,
                templateKey: 'PARTICIPANT_CONFIRMATION',
                context: {
                    participantName: participant.participantName,
                    confirmationLink,
                    participantCode: participant.participantCode
                }
            }, {
                headers: { Authorization: token }
            }));
            this.logger.log(`E-mail de confirmação enviado para ${email}`);
            return null; // Sucesso
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.message || 'Erro desconhecido';
            this.logger.error(`Falha ao enviar e-mail para ${email}: ${errorMsg}`);
            return errorMsg;
        }
    }

    private async resolveOrCreateUser(row: ParsedParticipantRow, unitId: string, token: string) {
        const baseURL = process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000';

        // Buscar por código de empregado
        const searchResp = await firstValueFrom(this.httpService.get(`${baseURL}/api/v1/users`, {
            params: { q: row.code, limit: 1 },
            headers: { Authorization: token }
        }));

        const users = searchResp.data?.data || [];
        const existing = users.find((u: any) => u.employeeCode === row.code || u.employee_code === row.code);

        if (existing) return existing.id;

        // Gerar username a partir do código do participante
        const username = `participant_${row.code}`.toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const tempPassword = uuidv4().substring(0, 12);

        // Criar com todos os campos obrigatórios do CreateUserDto
        const createResp = await firstValueFrom(this.httpService.post(`${baseURL}/api/v1/users`, {
            fullName: row.name,
            preferredName: row.name.split(' ')[0], // Primeiro nome
            personalEmail: row.email,
            primaryPhone: row.phone || '(00) 00000-0000',
            username,
            password: tempPassword,
            employeeCode: row.code,
            organizationalUnitId: unitId,
            status: 'ACTIVE',
            forcePasswordReset: true,
        }, {
            headers: { Authorization: token }
        }));

        return createResp.data.id;
    }

    private async findUnitByCode(unitCode: string, token: string) {
        if (!unitCode) return null;
        const baseURL = process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000';

        const unitSearchResp = await firstValueFrom(this.httpService.get(`${baseURL}/api/v1/organizational-units`, {
            params: { q: unitCode, limit: 1 },
            headers: { Authorization: token }
        }));

        const units = unitSearchResp.data?.data || [];
        return units.find((u: any) => u.code === unitCode);
    }

    private async linkUserToUnit(userId: string, unitId: string, token: string) {
        const baseURL = process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000';

        // Vincular usuário à unidade
        await firstValueFrom(this.httpService.post(`${baseURL}/api/v1/organizational-units/${unitId}/users`, {
            userIds: [userId]
        }, {
            headers: { Authorization: token }
        }));
    }

    private async getNextVersion(campaignId: string): Promise<number> {
        const last = await this.importRepository.findOne({
            where: { campaignId, groupType: 'PARTICIPANTES' },
            order: { version: 'DESC' }
        });
        return (last?.version ?? 0) + 1;
    }
}
