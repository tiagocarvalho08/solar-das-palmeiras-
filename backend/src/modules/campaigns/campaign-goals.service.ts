import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as XLSX from 'xlsx';
import { CampaignGoalImport } from './entities/campaign-goal-import.entity';
import { CampaignGoal } from './entities/campaign-goal.entity';
import { Campaign } from './campaign.entity';
import { ImportGoalsDto } from './dto/import-goals.dto';
import { AuditService } from '../audit/audit.service';
import { GoalType } from './enums/goal-type.enum';

interface ParsedGoalRow {
    participantCode: string;
    participantName: string;
    rankingPosition?: number;
    score: string;
    groupName: string;
    gapValue?: string;
    goalValue?: string;
}

const EXPECTED_HEADERS = [
    'Código do participante',
    'Nome do participante',
    'Posição do participante no ranking',
    'Pontuação',
    'Nome do Grupo',
    'Valor do GAP',
    'Meta Individual',
];

@Injectable()
export class CampaignGoalsService {
    private readonly logger = new Logger(CampaignGoalsService.name);

    constructor(
        @InjectRepository(CampaignGoalImport)
        private readonly goalImportRepository: Repository<CampaignGoalImport>,
        @InjectRepository(CampaignGoal)
        private readonly goalRepository: Repository<CampaignGoal>,
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,
        private readonly httpService: HttpService,
        private readonly auditService: AuditService,
    ) { }

    /**
     * Importa metas a partir de arquivo CSV ou Excel.
     * Cada importação gera uma nova versão do ranking.
     */
    async importGoals(
        campaignId: string,
        groupType: string,
        goalType: GoalType,
        file: Express.Multer.File,
        user: { id: string; name?: string },
        authToken: string,
    ): Promise<CampaignGoalImport> {
        // Validar campanha existente
        const campaign = await this.campaignRepository.findOne({ where: { id: campaignId } });
        if (!campaign) {
            throw new NotFoundException('Campanha não encontrada.');
        }

        // Parsear arquivo
        const rows = this.parseFile(file);

        if (rows.length === 0) {
            throw new BadRequestException('O arquivo não contém registros válidos.');
        }

        // Validar linhas
        this.validateRows(rows);

        // Resolver employee_codes → user_ids via API HTTP
        const resolvedRows = await this.resolveUsers(rows, authToken);

        // Calcular próxima versão (usando groupType fixo ou 'MULTIPLE')
        const nextVersion = await this.getNextVersion(campaignId, groupType, goalType);

        // Desativar TODAS as versões ativas anteriores da mesma campanha (v1.2.1)
        await this.goalImportRepository.update(
            {
                campaignId,
                isActive: true,
            },
            { isActive: false },
        );

        // Criar lote de importação
        const goalImport = this.goalImportRepository.create({
            campaignId,
            groupType,
            goalType,
            version: nextVersion,
            fileName: file.originalname,
            totalRecords: resolvedRows.length,
            isActive: true,
            importedById: user.id,
            importedByName: user.name || 'Sistema',
        });

        const savedImport = await this.goalImportRepository.save(goalImport);

        // Criar metas individuais
        const goals = resolvedRows.map((row) =>
            this.goalRepository.create({
                importId: savedImport.id,
                participantCode: row.participantCode,
                participantName: row.participantName,
                rankingPosition: row.rankingPosition,
                score: row.score,
                groupName: row.groupName, // <--- Importante: o grupo vem da linha
                gapValue: row.gapValue,
                goalValue: row.goalValue,
                userId: row.userId,
            }),
        );

        await this.goalRepository.save(goals);

        // Auditoria
        await this.auditService.registerEvent({
            operation: 'CAMPAIGN_GOALS_IMPORTED',
            moduleName: 'campaigns',
            user: { id: user.id },
            detail: {
                campaignId,
                importId: savedImport.id,
                version: nextVersion,
                groupType,
                goalType,
                totalRecords: resolvedRows.length,
                fileName: file.originalname,
            },
        });

        return savedImport;
    }

    /**
     * Lista histórico de importações (versões) de uma campanha.
     */
    async findImportsByCampaign(
        campaignId: string,
        page = 1,
        limit = 20,
    ) {
        const qb = this.goalImportRepository.createQueryBuilder('imp')
            .where('imp.campaign_id = :campaignId', { campaignId })
            .orderBy('imp.version', 'DESC')
            .skip((page - 1) * limit)
            .take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Lista metas de uma versão específica.
     */
    /**
     * Lista metas de uma versão específica.
     */
    async findGoalsByImport(
        importId: string,
        page = 1,
        limit = 50,
    ) {
        const goalImport = await this.goalImportRepository.findOne({ where: { id: importId } });
        if (!goalImport) {
            throw new NotFoundException('Importação não encontrada.');
        }

        const qb = this.goalRepository.createQueryBuilder('goal')
            .where('goal.import_id = :importId', { importId })
            .orderBy('goal.ranking_position', 'ASC', 'NULLS LAST')
            .skip((page - 1) * limit)
            .take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
                importVersion: goalImport.version,
                isActive: goalImport.isActive,
                groupType: goalImport.groupType,
                goalType: goalImport.goalType,
            },
        };
    }

    async findParticipantsByCampaign(campaignId: string) {
        return this.goalRepository.createQueryBuilder('goal')
            .innerJoin('goal.goalImport', 'imp')
            .where('imp.campaign_id = :campaignId', { campaignId })
            .andWhere('imp.group_type = :type', { type: 'PARTICIPANTES' })
            .orderBy('goal.createdAt', 'DESC')
            .getMany();
    }

    /**
     * Restaura uma versão anterior como ativa.
     */
    async restoreImport(
        campaignId: string,
        importId: string,
        user: { id: string; name?: string },
    ): Promise<CampaignGoalImport> {
        const importToRestore = await this.goalImportRepository.findOne({
            where: { id: importId, campaignId },
        });

        if (!importToRestore) {
            throw new NotFoundException('Importação não encontrada para esta campanha.');
        }

        if (importToRestore.isActive) {
            throw new BadRequestException('Esta versão já está ativa.');
        }

        // Desativar a versão ativa atual
        await this.goalImportRepository.update(
            {
                campaignId,
                groupType: importToRestore.groupType,
                goalType: importToRestore.goalType,
                isActive: true,
            },
            { isActive: false },
        );

        // Ativar a versão selecionada
        importToRestore.isActive = true;
        const restored = await this.goalImportRepository.save(importToRestore);

        // Auditoria
        await this.auditService.registerEvent({
            operation: 'CAMPAIGN_GOALS_RESTORED',
            moduleName: 'campaigns',
            user: { id: user.id },
            detail: {
                campaignId,
                importId,
                restoredVersion: importToRestore.version,
                groupType: importToRestore.groupType,
                goalType: importToRestore.goalType,
            },
        });

        return restored;
    }

    // ────────────────── Métodos Privados ──────────────────

    /**
     * Parseia arquivo CSV (separador ;) ou Excel (.xlsx/.xls).
     */
    private parseFile(file: Express.Multer.File): ParsedGoalRow[] {
        const extension = file.originalname.split('.').pop()?.toLowerCase();

        if (extension === 'csv') {
            return this.parseCsv(file.buffer);
        }

        if (extension === 'xlsx' || extension === 'xls') {
            return this.parseExcel(file.buffer);
        }

        throw new BadRequestException(
            'Formato de arquivo não suportado. Use CSV (.csv) ou Excel (.xlsx, .xls).',
        );
    }

    private parseCsv(buffer: Buffer): ParsedGoalRow[] {
        const content = buffer.toString('utf-8');
        const lines = content.split(/\r?\n/).filter((line) => line.trim().length > 0);

        if (lines.length < 2) {
            throw new BadRequestException('O arquivo CSV deve conter pelo menos cabeçalho e uma linha de dados.');
        }

        // Validar cabeçalho
        const headerLine = lines[0];
        const headers = headerLine.split(';').map((h) => h.trim());
        this.validateHeaders(headers);

        // Parsear linhas de dados
        const rows: ParsedGoalRow[] = [];
        for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(';').map((c) => c.trim());

            if (cols.length < 6) {
                throw new BadRequestException(
                    `Linha ${i + 1}: número de colunas insuficiente. Esperado 6, encontrado ${cols.length}.`,
                );
            }

            rows.push({
                participantCode: cols[0],
                participantName: cols[1],
                rankingPosition: cols[2] ? parseInt(cols[2], 10) || undefined : undefined,
                score: cols[3],
                groupName: cols[4],
                gapValue: cols[5] || undefined,
                goalValue: cols[6] || undefined,
            });
        }

        return rows;
    }

    private parseExcel(buffer: Buffer): ParsedGoalRow[] {
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];

        if (!sheetName) {
            throw new BadRequestException('O arquivo Excel não contém planilhas.');
        }

        const sheet = workbook.Sheets[sheetName];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        if (jsonData.length < 2) {
            throw new BadRequestException('O arquivo Excel deve conter pelo menos cabeçalho e uma linha de dados.');
        }

        // Validar cabeçalho
        const headers = (jsonData[0] as any[]).map((h) => String(h).trim());
        this.validateHeaders(headers);

        // Parsear linhas de dados
        const rows: ParsedGoalRow[] = [];
        for (let i = 1; i < jsonData.length; i++) {
            const cols = jsonData[i];

            if (!cols || cols.length < 4) {
                continue; // Pular linhas vazias
            }

            rows.push({
                participantCode: String(cols[0] ?? '').trim(),
                participantName: String(cols[1] ?? '').trim(),
                rankingPosition: cols[2] ? parseInt(String(cols[2]), 10) || undefined : undefined,
                score: String(cols[3] ?? '').trim(),
                groupName: String(cols[4] ?? '').trim(),
                gapValue: cols[5] ? String(cols[5]).trim() : undefined,
                goalValue: cols[6] ? String(cols[6]).trim() : undefined,
            });
        }

        return rows;
    }

    private validateHeaders(headers: string[]) {
        // Relaxado (v1.2.1): Valida apenas a quantidade mínima de colunas, ignorando o texto dos nomes.
        if (headers.length < 7) {
            throw new BadRequestException(
                `Arquivo inválido. Esperado ao menos 7 colunas, encontrado: ${headers.length}.`,
            );
        }
    }

    private validateRows(rows: ParsedGoalRow[]) {
        const participantCodes = new Set<string>();

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const lineNum = i + 2;

            if (!row.participantCode) {
                throw new BadRequestException(`Linha ${lineNum}: código do participante é obrigatório.`);
            }

            if (!row.participantName) {
                throw new BadRequestException(`Linha ${lineNum}: nome do participante é obrigatório.`);
            }

            if (!row.score) {
                throw new BadRequestException(`Linha ${lineNum}: pontuação é obrigatória.`);
            }

            if (!row.groupName) {
                throw new BadRequestException(`Linha ${lineNum}: nome do grupo é obrigatório.`);
            }

            const key = `${row.participantCode}__${row.groupName}`;
            if (participantCodes.has(key)) {
                throw new BadRequestException(
                    `Linha ${lineNum}: participante "${row.participantCode}" duplicado no grupo "${row.groupName}".`,
                );
            }
            participantCodes.add(key);

            if (row.rankingPosition !== undefined && row.rankingPosition < 0) {
                throw new BadRequestException(`Linha ${lineNum}: posição no ranking não pode ser negativa.`);
            }
        }
    }

    private async resolveUsers(
        rows: ParsedGoalRow[],
        authToken: string,
    ): Promise<(ParsedGoalRow & { userId?: string })[]> {
        const resolvedRows: (ParsedGoalRow & { userId?: string })[] = [];
        const uniqueCodes = [...new Set(rows.map((r) => r.participantCode))];
        const codeToUserIdMap = new Map<string, string>();

        for (const code of uniqueCodes) {
            try {
                const response = await firstValueFrom(
                    this.httpService.get('/api/v1/users', {
                        params: { q: code, limit: 1 },
                        headers: { Authorization: authToken },
                        baseURL: 'http://localhost:3000',
                    }),
                );

                const users = response.data?.data;
                if (users && users.length > 0) {
                    const matched = users.find(
                        (u: any) => u.employeeCode === code || u.employee_code === code,
                    );
                    if (matched) {
                        codeToUserIdMap.set(code, matched.id);
                    }
                }
            } catch (err) {
                this.logger.warn(`Não foi possível resolver o usuário com código '${code}': ${err.message}`);
            }
        }

        for (const row of rows) {
            resolvedRows.push({
                ...row,
                userId: codeToUserIdMap.get(row.participantCode),
            });
        }

        return resolvedRows;
    }

    private async getNextVersion(
        campaignId: string,
        groupType: string,
        goalType: GoalType,
    ): Promise<number> {
        const lastImport = await this.goalImportRepository.findOne({
            where: { campaignId, groupType, goalType },
            order: { version: 'DESC' },
        });

        return (lastImport?.version ?? 0) + 1;
    }
    /**
     * Retorna o ranking ativo de uma campanha, agrupado por grupo lido do arquivo.
     */
    async getActiveRanking(campaignId: string) {
        const campaign = await this.campaignRepository.findOneOrFail({
            where: { id: campaignId },
        });

        // Busca a importação ativa mais recente para cada goalType
        const activeImports = await this.goalImportRepository.find({
            where: { campaignId, isActive: true },
            order: { goalType: 'ASC', version: 'DESC' },
        });

        if (!activeImports.length) {
            return {
                campaign: {
                    id: campaign.id,
                    name: campaign.name,
                    startDate: campaign.startDate,
                    endDate: campaign.endDate,
                    logoFileId: campaign.logoFileId,
                    color1: campaign.color1 || '#0066CC',
                    color2: campaign.color2 || '#E63946',
                    color3: campaign.color3 || '#FFFFFF',
                },
                groups: [],
            };
        }

        const groupsMap = new Map<string, {
            groupType: string;
            goalType: GoalType;
            version: number;
            importId: string;
            totalRecords: number;
            goals: any[];
        }>();

        for (const imp of activeImports) {
            const goals = await this.goalRepository.find({
                where: { importId: imp.id },
                order: { rankingPosition: 'ASC' },
            });

            // Agrupar metas pelo campo groupName que está na linha
            for (const goal of goals) {
                const gName = goal.groupName || 'Geral';
                if (!groupsMap.has(gName)) {
                    groupsMap.set(gName, {
                        groupType: gName,
                        goalType: imp.goalType,
                        version: imp.version,
                        importId: imp.id,
                        totalRecords: 0,
                        goals: [],
                    });
                }
                const gRef = groupsMap.get(gName);
                if (gRef) {
                    gRef.goals.push(goal);
                    gRef.totalRecords++;
                }
            }
        }

        // Calcular data da última atualização com base nas importações ativas
        const lastUpdated = activeImports.length > 0
            ? new Date(Math.max(...activeImports.map(i => new Date(i.updatedAt).getTime())))
            : undefined;

        return {
            campaign: {
                id: campaign.id,
                name: campaign.name,
                startDate: campaign.startDate,
                endDate: campaign.endDate,
                logoFileId: campaign.logoFileId,
                color1: campaign.color1 || '#0066CC',
                color2: campaign.color2 || '#E63946',
                color3: campaign.color3 || '#FFFFFF',
            },
            groups: Array.from(groupsMap.values()),
            updatedAt: lastUpdated?.toISOString(),
        };
    }

    /**
     * Retorna os números individuais de um participante na campanha.
     * Somente o próprio usuário ou um administrador podem acessar.
     */
    async getMyNumbers(
        campaignId: string,
        targetUserId: string,
        requestUserId: string,
        isAdmin: boolean,
    ) {
        // Regra de segurança: Somente o próprio usuário ou administrador
        if (targetUserId !== requestUserId && !isAdmin) {
            throw new BadRequestException('Acesso negado aos números individuais deste usuário.');
        }

        const campaign = await this.campaignRepository.findOne({ where: { id: campaignId } });
        if (!campaign) {
            throw new NotFoundException('Campanha não encontrada.');
        }

        // Buscar importações ativas da campanha
        const activeImports = await this.goalImportRepository.find({
            where: { campaignId, isActive: true },
        });

        if (!activeImports.length) {
            return [];
        }

        const importIds = activeImports.map((imp) => imp.id);

        // Buscar metas do usuário nestas importações
        const goals = await this.goalRepository.find({
            where: {
                importId: In(importIds),
                userId: targetUserId,
            },
            relations: ['goalImport'],
            order: { createdAt: 'DESC' },
        });

        // Mapear para o formato de resposta
        const results = goals.map((goal) => ({
            rankingPosition: goal.rankingPosition,
            participantCode: goal.participantCode,
            participantName: goal.participantName,
            goalType: (goal as any).goalImport?.goalType,
            groupName: goal.groupName,
            goalValue: goal.goalValue,
            score: goal.score,
            gapValue: goal.gapValue,
            updatedAt: goal.updatedAt,
        }));

        // Registro de Auditoria (Visualização)
        await this.auditService.registerEvent({
            operation: 'CAMPAIGN_INDIVIDUAL_NUMBERS_VIEWED',
            moduleName: 'campaigns',
            user: { id: requestUserId },
            detail: {
                campaignId,
                targetUserId,
                viewedAt: new Date(),
                recordsFound: results.length,
            },
        });

        return results;
    }
}

