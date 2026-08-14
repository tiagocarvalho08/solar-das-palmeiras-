import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { DumontAccount } from './entities/dumont-account.entity';
import { OrganizationalUnitService } from '../organizational-unit/organizational-unit.service';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';

@Injectable()
export class DumontAccountService {
    private readonly logger = new Logger(DumontAccountService.name);

    constructor(
        @InjectRepository(DumontAccount)
        private readonly accountRepository: Repository<DumontAccount>,
        private readonly ouService: OrganizationalUnitService,
    ) {}

    /**
     * Verifica se um usuário tem acesso a uma conta específica.
     * O acesso é concedido se a UO do usuário faz parte da hierarquia
     * da UO vinculada à conta (a UO da conta ou qualquer subunidade).
     */
    async userHasAccessToAccount(userOrganizationalUnitId: string | null, accountId: string): Promise<boolean> {
        if (!userOrganizationalUnitId) {
            return false;
        }

        const account = await this.accountRepository.findOne({ where: { id: accountId } });
        if (!account) {
            return false;
        }

        // A UO da conta deve ser descendente da UO do usuário (quem está em cima enxerga quem está embaixo)
        const allowedOuIds = await this.ouService.findDescendantIds(userOrganizationalUnitId);
        return allowedOuIds.includes(account.organizational_unit_id);
    }

    /**
     * Retorna todas as contas às quais um usuário tem acesso,
     * baseado na UO do usuário e na hierarquia organizacional.
     */
    async findAccessibleAccounts(userOrganizationalUnitId: string | null): Promise<DumontAccount[]> {
        if (!userOrganizationalUnitId) {
            return [];
        }

        // Buscar todas as contas
        const allAccounts = await this.accountRepository.find({
            relations: ['organizational_unit'],
            order: { name: 'ASC' },
        });

        // Buscar UOs descendentes a partir da UO do usuário (uma única chamada otimizada)
        const allowedOuIds = await this.ouService.findDescendantIds(userOrganizationalUnitId);
        const accessibleAccounts: DumontAccount[] = [];

        for (const account of allAccounts) {
            if (allowedOuIds.includes(account.organizational_unit_id)) {
                accessibleAccounts.push(account);
            }
        }

        return accessibleAccounts;
    }

    /**
     * Retorna uma conta pelo ID, validando se o usuário tem acesso.
     */
    async findOneWithAccess(accountId: string, userOrganizationalUnitId: string | null): Promise<DumontAccount> {
        const hasAccess = await this.userHasAccessToAccount(userOrganizationalUnitId, accountId);
        if (!hasAccess) {
            throw new ForbiddenException('Você não possui acesso a esta conta.');
        }

        const account = await this.accountRepository.findOne({
            where: { id: accountId },
            relations: ['organizational_unit'],
        });

        if (!account) {
            throw new NotFoundException(`Conta com ID ${accountId} não encontrada.`);
        }

        return account;
    }

    /**
     * Lista todas as contas (administração).
     */
    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<DumontAccount>> {
        const { page = 1, limit = 20, q, sort, order = Order.DESC } = paginationDto;

        const qb = this.accountRepository.createQueryBuilder('account')
            .leftJoinAndSelect('account.organizational_unit', 'ou');

        if (q) {
            qb.andWhere('(account.name ILIKE :q OR ou.name ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`account.${sort}`, order);
        } else {
            qb.orderBy('account.created_at', 'DESC');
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
     * Cria uma nova conta.
     */
    async create(data: { 
        name: string; 
        organizational_unit_id: string; 
        start_date?: Date | string; 
        weekly_credits_limit?: number; 
        end_date?: Date | string | null; 
    }): Promise<DumontAccount> {
        const account = this.accountRepository.create(data);
        const saved = await this.accountRepository.save(account);

        this.logger.log(`Conta criada: ${saved.id} - ${saved.name}`);

        const result = await this.accountRepository.findOne({
            where: { id: saved.id },
            relations: ['organizational_unit'],
        });

        if (!result) {
            throw new NotFoundException(`Conta com ID ${saved.id} não pôde ser recarregada.`);
        }

        return result;
    }

    /**
     * Atualiza uma conta existente.
     */
    async update(
        id: string, 
        data: Partial<{ 
            name: string; 
            organizational_unit_id: string; 
            start_date: Date | string; 
            weekly_credits_limit: number; 
            end_date: Date | string | null; 
        }>
    ): Promise<DumontAccount> {
        const account = await this.accountRepository.findOne({ where: { id } });
        if (!account) {
            throw new NotFoundException(`Conta com ID ${id} não encontrada.`);
        }

        Object.assign(account, data);
        await this.accountRepository.save(account);

        const result = await this.accountRepository.findOne({
            where: { id },
            relations: ['organizational_unit'],
        });

        if (!result) {
            throw new NotFoundException(`Conta com ID ${id} não pôde ser recarregada.`);
        }

        return result;
    }

    /**
     * Busca uma conta pelo ID (sem verificação de acesso, para uso interno).
     */
    async findOne(id: string): Promise<DumontAccount> {
        const account = await this.accountRepository.findOne({
            where: { id },
            relations: ['organizational_unit'],
        });

        if (!account) {
            throw new NotFoundException(`Conta com ID ${id} não encontrada.`);
        }

        return account;
    }
}
