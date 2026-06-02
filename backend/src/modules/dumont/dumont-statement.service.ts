import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DumontStatementEntry } from './entities/dumont-statement-entry.entity';
import { DumontAccountService } from './dumont-account.service';
import { AuditService } from '../audit/audit.service';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';

export interface CreateStatementDto {
    account_id: string;
    functionality_name: string;
    status: string;
    credits_consumed: number;
    detailed_text: string;
    delivery_summary?: string;
    credits_justification?: string;
    observations?: string;
    created_at?: string | Date;
}

export interface UpdateStatementDto {
    functionality_name?: string;
    status?: string;
    credits_consumed?: number;
    detailed_text?: string;
    delivery_summary?: string;
    credits_justification?: string;
    observations?: string;
    created_at?: string | Date;
}

@Injectable()
export class DumontStatementService {
    private readonly logger = new Logger(DumontStatementService.name);

    constructor(
        @InjectRepository(DumontStatementEntry)
        private readonly statementRepository: Repository<DumontStatementEntry>,
        private readonly accountService: DumontAccountService,
        private readonly auditService: AuditService,
    ) {}

    /**
     * Lista lançamentos de extrato de uma conta específica.
     */
    async findByAccount(
        accountId: string,
        userOuId: string | null,
        paginationDto: PaginationDto,
    ): Promise<PaginatedResult<DumontStatementEntry>> {
        // Validar acesso à conta
        const hasAccess = await this.accountService.userHasAccessToAccount(userOuId, accountId);
        if (!hasAccess) {
            throw new ForbiddenException('Você não possui acesso ao extrato desta conta.');
        }

        const { page = 1, limit = 20, q, sort, order = Order.DESC } = paginationDto;

        const qb = this.statementRepository.createQueryBuilder('entry')
            .where('entry.account_id = :accountId', { accountId });

        if (q) {
            qb.andWhere('(entry.functionality_name ILIKE :q OR entry.detailed_text ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`entry.${sort}`, order);
        } else {
            qb.orderBy('entry.created_at', 'DESC');
        }

        qb.skip((page - 1) * limit).take(limit);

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
     * Retorna o total de créditos consumidos de uma conta, filtrado opcionalmente por status.
     */
    async getTotalCredits(accountId: string, status?: string): Promise<number> {
        const qb = this.statementRepository
            .createQueryBuilder('entry')
            .select('COALESCE(SUM(entry.credits_consumed), 0)', 'total')
            .where('entry.account_id = :accountId', { accountId });

        if (status) {
            qb.andWhere('entry.status = :status', { status });
        }

        const result = await qb.getRawOne();
        return parseInt(result.total, 10);
    }

    /**
     * Retorna estatísticas semanais e limite de créditos de uma conta (real e projetada).
     */
    async getWeeklyStats(accountId: string): Promise<{ 
        total: number; 
        projectedTotal: number;
        weeklyLimit: number; 
        averageWeeklyUsage: number; 
        projectedAverageWeeklyUsage: number;
        isClosed: boolean; 
    }> {
        const account = await this.accountService.findOne(accountId);
        if (!account) {
            throw new NotFoundException(`Conta com ID ${accountId} não encontrada.`);
        }

        // Total Real (apenas DELIVERED)
        const totalCredits = await this.getTotalCredits(accountId, 'DELIVERED');
        
        // Total Projetado (todos os lançamentos)
        const projectedTotalCredits = await this.getTotalCredits(accountId);
        
        // Buscar a data do lançamento mais antigo
        const oldestEntry = await this.statementRepository.createQueryBuilder('entry')
            .where('entry.account_id = :accountId', { accountId })
            .orderBy('entry.created_at', 'ASC')
            .getOne();

        let startDate = new Date(account.start_date);
        if (oldestEntry && new Date(oldestEntry.created_at) < startDate) {
            startDate = new Date(oldestEntry.created_at);
        }

        // Calcular semanas decorridas
        const endDate = account.end_date ? new Date(account.end_date) : new Date();
        const diffTime = Math.max(0, endDate.getTime() - startDate.getTime());
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        // Mínimo de 1 semana para evitar divisão por zero ou médias distorcidas no início
        // Arredonda para cima para considerar semanas parciais como 1 semana completa
        const weeks = Math.max(1, Math.ceil(diffDays / 7));
        
        const averageWeeklyUsage = Math.round(totalCredits / weeks);
        const projectedAverageWeeklyUsage = Math.round(projectedTotalCredits / weeks);

        const isClosed = account.end_date ? new Date() >= new Date(account.end_date) : false;

        return {
            total: totalCredits,
            projectedTotal: projectedTotalCredits,
            weeklyLimit: account.weekly_credits_limit,
            averageWeeklyUsage,
            projectedAverageWeeklyUsage,
            isClosed
        };
    }

    /**
     * Cria um novo lançamento de extrato.
     */
    async create(
        dto: CreateStatementDto,
        user: { id: string; name?: string; email?: string },
    ): Promise<DumontStatementEntry> {
        const account = await this.accountService.findOne(dto.account_id);
        if (account && account.end_date && new Date() >= new Date(account.end_date)) {
            throw new ForbiddenException('Esta conta foi encerrada e não aceita novos lançamentos de extrato.');
        }

        const entry = this.statementRepository.create({
            ...dto,
            created_by_user_id: user.id,
            created_at: dto.created_at ? new Date(dto.created_at) : undefined,
        });

        const saved = await this.statementRepository.save(entry);

        // Auditoria
        await this.auditService.logDataChange(
            'dumont_statement_entry',
            saved.id,
            'INSERT',
            null,
            { ...dto, created_by_user_id: user.id },
            user,
        );

        this.logger.log(`Lançamento de extrato criado: ${saved.id} para conta ${dto.account_id}`);
        return saved;
    }

    /**
     * Atualiza um lançamento existente.
     */
    async update(
        id: string,
        dto: UpdateStatementDto,
        user: { id: string; name?: string; email?: string },
    ): Promise<DumontStatementEntry> {
        const entry = await this.statementRepository.findOne({ where: { id } });
        if (!entry) {
            throw new NotFoundException(`Lançamento com ID ${id} não encontrado.`);
        }

        const oldData = { ...entry };

        // Aplicar mudanças
        const { created_at, ...rest } = dto;
        if (created_at) {
            entry.created_at = new Date(created_at);
        }
        Object.assign(entry, rest);
        const updated = await this.statementRepository.save(entry);

        // Auditoria com diff de dados
        await this.auditService.logDataChange(
            'dumont_statement_entry',
            id,
            'UPDATE',
            oldData,
            dto,
            user,
        );

        this.logger.log(`Lançamento de extrato atualizado: ${id}`);
        return updated;
    }

    /**
     * Remove um lançamento do extrato.
     */
    async remove(
        id: string,
        user: { id: string; name?: string; email?: string },
    ): Promise<void> {
        const entry = await this.statementRepository.findOne({ where: { id } });
        if (!entry) {
            throw new NotFoundException(`Lançamento com ID ${id} não encontrado.`);
        }

        const oldData = { ...entry };

        await this.statementRepository.remove(entry);

        // Auditoria
        await this.auditService.logDataChange(
            'dumont_statement_entry',
            id,
            'DELETE',
            oldData,
            null,
            user,
        );

        this.logger.log(`Lançamento de extrato removido: ${id}`);
    }

    /**
     * Busca um lançamento pelo ID.
     */
    async findOne(id: string): Promise<DumontStatementEntry> {
        const entry = await this.statementRepository.findOne({
            where: { id },
            relations: ['account'],
        });

        if (!entry) {
            throw new NotFoundException(`Lançamento com ID ${id} não encontrado.`);
        }

        return entry;
    }
}
