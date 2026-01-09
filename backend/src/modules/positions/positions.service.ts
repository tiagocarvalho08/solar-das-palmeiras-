import { BadRequestException, Injectable, Logger, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, Not, ILike } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Position, PositionStatus } from './entities/position.entity';
import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { PositionItem } from './entities/position-item.entity';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { AuditService } from '../audit/audit.service'; // Importando AuditService

@Injectable()
export class PositionsService {
    private readonly logger = new Logger(PositionsService.name);

    constructor(
        @InjectRepository(Position)
        private positionsRepository: Repository<Position>,
        @InjectRepository(PositionItem)
        private positionItemsRepository: Repository<PositionItem>,
        private auditService: AuditService,
    ) { }

    async create(createPositionDto: CreatePositionDto) {
        // Validação de nome duplicado (case insensitive)
        const existingName = await this.positionsRepository.findOne({
            where: { name: ILike(createPositionDto.name.trim()) }
        });

        if (existingName) {
            throw new ConflictException('Já existe um cargo com este nome (ignorando maiúsculas/minúsculas).');
        }

        // Validação de datas
        if (createPositionDto.validTo) {
            const validFrom = new Date(createPositionDto.validFrom);
            const validTo = new Date(createPositionDto.validTo);
            const now = new Date();
            now.setHours(0, 0, 0, 0);

            if (validTo < now) {
                throw new BadRequestException('A data de fim não pode ser no passado no momento da criação.');
            }
            if (validTo < validFrom) {
                throw new BadRequestException('A data de fim deve ser posterior ou igual à data de início.');
            }
        }

        // Carga horária
        if (createPositionDto.workloadHoursDaily !== undefined && createPositionDto.workloadHoursDaily <= 0) {
            throw new BadRequestException('Carga horária diária deve ser maior que zero.');
        }

        const position = this.positionsRepository.create(createPositionDto);
        return await this.positionsRepository.save(position);
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<Position>> {
        const { page = 1, limit = 10, q, filters, sort, order = Order.ASC } = paginationDto;

        const qb = this.positionsRepository.createQueryBuilder('position')
            .leftJoinAndSelect('position.items', 'items')
            .leftJoinAndSelect('position.organizationalUnit', 'organizationalUnit');

        TypeORMQueryBuilder.applyFilters(qb, filters);

        if (q) {
            qb.andWhere('position.name ILIKE :q', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`position.${sort}`, order);
        } else {
            qb.orderBy('position.name', 'ASC');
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
            }
        };
    }

    async findActive() {
        return this.positionsRepository.find({
            where: { status: PositionStatus.ACTIVE },
            order: { name: 'ASC' }
        });
    }

    async findOne(id: string) {
        return this.positionsRepository.findOne({
            where: { id },
            relations: ['items', 'previousPosition', 'nextPosition', 'organizationalUnit']
        });
    }

    async update(id: string, updatePositionDto: UpdatePositionDto) {
        const position = await this.positionsRepository.findOne({ where: { id } });
        if (!position) {
            throw new BadRequestException('Cargo não encontrado.');
        }

        if (position.status === PositionStatus.INACTIVE) {
            throw new BadRequestException('Não é permitido editar um cargo desativado. Crie um novo se necessário.');
        }

        if (updatePositionDto.name && updatePositionDto.name.trim().toLowerCase() !== position.name.trim().toLowerCase()) {
            const existingName = await this.positionsRepository.findOne({
                where: {
                    name: ILike(updatePositionDto.name.trim()),
                    id: Not(id)
                }
            });
            if (existingName) {
                throw new ConflictException('Já existe um cargo com este nome.');
            }
        }

        if (updatePositionDto.validTo !== undefined || updatePositionDto.validFrom !== undefined) {
            const validFromStr = updatePositionDto.validFrom || position.validFrom;
            const validToStr = updatePositionDto.validTo !== undefined ? updatePositionDto.validTo : position.validTo;

            if (validToStr) {
                const dFrom = new Date(validFromStr);
                const dTo = new Date(validToStr);
                if (dTo < dFrom) {
                    throw new BadRequestException('A data de fim deve ser posterior ou igual à data de início.');
                }
            }
        }

        // Manually handle orphan removal since TypeORM option is failing
        if (updatePositionDto.items) {
            await this.positionItemsRepository.delete({ position: { id } });
        }

        const updated = await this.positionsRepository.preload({
            id: id,
            ...updatePositionDto,
            items: updatePositionDto.items as PositionItem[],
        });

        if (!updated) throw new BadRequestException('Cargo não encontrado para atualização.');

        return await this.positionsRepository.save(updated);
    }

    async remove(id: string) {
        const position = await this.findOne(id);
        if (!position) throw new BadRequestException('Cargo não encontrado');
        return this.positionsRepository.remove(position); // TypeORM check FK constraints naturally
    }

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async handleCron() {
        this.logger.debug('Running Cron: Deactivating expired positions...');

        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        const todayStr = `${yyyy}-${mm}-${dd}`;

        const expiredPositions = await this.positionsRepository.createQueryBuilder('position')
            .where('position.status = :status', { status: PositionStatus.ACTIVE })
            .andWhere('position.valid_to IS NOT NULL')
            .andWhere('position.valid_to < :today', { today: todayStr })
            .getMany();

        this.logger.debug(`Found ${expiredPositions.length} positions to deactivate.`);

        for (const pos of expiredPositions) {
            const oldStatus = pos.status;
            pos.status = PositionStatus.INACTIVE;
            await this.positionsRepository.save(pos);

            await this.auditService.logDataChange(
                'positions',
                pos.id,
                'UPDATE',
                { status: oldStatus },
                { status: PositionStatus.INACTIVE },
                { id: 'system', name: 'System Cron Job' }
            );
        }
    }
}
