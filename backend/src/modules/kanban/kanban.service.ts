import { Injectable, NotFoundException, ConflictException, BadRequestException, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, Not, In } from 'typeorm';
import { Squad } from './entities/squad.entity';
import { SquadMember } from './entities/squad-member.entity';
import { Sprint, SprintStatus } from './entities/sprint.entity';
import { Lane } from './entities/lane.entity';
import { Card } from './entities/card.entity';
import { CardComment, CommentType } from './entities/card-comment.entity';
import { SquadMessage } from './entities/squad-message.entity';
import { CreateSquadDto, UpdateSquadDto, AddMemberDto, CreateCardDto, UpdateCardDto, CreateCardCommentDto } from './dto';
import { CreateSquadMessageDto } from './dto/create-squad-message.dto';
import { CardType } from './entities/card-type.entity';
import { CreateCardTypeDto } from './dto/create-card-type.dto';
import { UpdateCardTypeDto } from './dto/update-card-type.dto';


import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import { CreateLaneDto } from './dto/create-lane.dto';
import { UpdateLaneDto } from './dto/update-lane.dto';
import { ReorderLanesDto } from './dto/reorder-lanes.dto';
import { CloseSprintDto } from './dto/close-sprint.dto';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { AuditService } from '../audit/audit.service';
import { User } from '../users/user.entity';
import { AutomationService } from './automation.service';
import { getKanbanTranslation } from './kanban.i18n';

export interface ChatThreadItem {
    type: 'MESSAGE' | 'CARD';
    id: string;
    content: string;
    createdAt: string; // or Date
    author: any;
    replies: any[];
    commentsCount?: number;
    status?: string;
    data: any;
}

@Injectable()
export class KanbanService implements OnModuleInit {
    private readonly logger = new Logger(KanbanService.name);

    constructor(
        @InjectRepository(Squad)
        private squadRepository: Repository<Squad>,
        @InjectRepository(SquadMember)
        private squadMemberRepository: Repository<SquadMember>,
        @InjectRepository(Sprint)
        private sprintRepository: Repository<Sprint>,
        @InjectRepository(Lane)
        private laneRepository: Repository<Lane>,
        @InjectRepository(Card)
        private cardRepository: Repository<Card>,
        @InjectRepository(CardComment)
        private cardCommentRepository: Repository<CardComment>,
        @InjectRepository(SquadMessage)
        private squadMessageRepository: Repository<SquadMessage>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(CardType)
        private cardTypeRepository: Repository<CardType>,
        private auditService: AuditService,
        private automationService: AutomationService,
        private configService: ConfigurationService,
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'kanban',
            labelI18nKey: 'kanban:config.title',
            icon: 'Trello',
            category: 'features',
            items: [
                { key: 'ai_enabled', type: 'boolean', labelI18nKey: 'kanban:config.ai_enabled', defaultValue: 'false', scope: 'GLOBAL' },
                { key: 'openai_api_key', type: 'password', labelI18nKey: 'kanban:config.openai_api_key', scope: 'GLOBAL', condition: { key: 'ai_enabled', operator: 'eq', value: true } },
                { key: 'openai_model', type: 'select', labelI18nKey: 'kanban:config.openai_model', options: ['gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo', 'gpt-5.2'], defaultValue: 'gpt-4o', scope: 'GLOBAL', condition: { key: 'ai_enabled', operator: 'eq', value: true } },
                { key: 'openai_base_url', type: 'text', labelI18nKey: 'kanban:config.openai_base_url', defaultValue: 'https://api.openai.com/v1', scope: 'GLOBAL', condition: { key: 'ai_enabled', operator: 'eq', value: true } },
                { key: 'ai_max_cards_per_execution', type: 'number', labelI18nKey: 'kanban:config.ai_max_cards_per_execution', defaultValue: '10', scope: 'GLOBAL', condition: { key: 'ai_enabled', operator: 'eq', value: true } },
            ]
        });
        this.logger.log('Kanban configuration registered.');
    }

    // ==================== SQUADS ====================

    async createSquad(dto: CreateSquadDto): Promise<Squad> {
        // Validação de nome duplicado (case insensitive)
        const existing = await this.squadRepository.findOne({
            where: { name: ILike(dto.name.trim()) },
        });

        if (existing) {
            throw new ConflictException('Squad with this name already exists');
        }

        const squad = this.squadRepository.create(dto);
        const saved = await this.squadRepository.save(squad);

        await this.auditService.logDataChange(
            'kanban_squads',
            saved.id,
            'INSERT',
            null,
            saved,
        );

        return saved;
    }

    async findAllSquads(paginationDto: PaginationDto): Promise<PaginatedResult<Squad>> {
        const { page = 1, limit = 10, q, filters, sort, order = Order.ASC } = paginationDto;

        // Separar filtros customizados dos filtros genéricos de coluna
        const onlyMySquads = filters?.onlyMySquads;
        const userId = filters?.userId;

        // Clonar para não mutar o DTO original
        const columnFilters = { ...filters };
        delete columnFilters.onlyMySquads;
        delete columnFilters.userId;

        const qb = this.squadRepository.createQueryBuilder('squad')
            .leftJoin('squad.members', 'members')
            .addSelect('COUNT(members.id)', 'membersCount')
            .groupBy('squad.id');

        TypeORMQueryBuilder.applyFilters(qb, columnFilters);

        if (q) {
            qb.andWhere('squad.name ILIKE :q', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`squad.${sort}`, order);
        } else {
            qb.orderBy('squad.name', 'ASC');
        }

        // Get total before pagination
        const countQb = this.squadRepository.createQueryBuilder('squad');

        // Filter by member if userId is provided
        this.logger.log(`[findAllSquads] onlyMySquads=${onlyMySquads} (${typeof onlyMySquads}), userId=${userId} (${typeof userId})`);
        if (onlyMySquads && userId) {
            this.logger.log(`[findAllSquads] Applying INNER JOIN filter for userId=${userId}`);
            qb.innerJoin('squad.members', 'm', 'm.userId = :userId', { userId });
            countQb.innerJoin('squad.members', 'm', 'm.userId = :userId', { userId });
        }

        TypeORMQueryBuilder.applyFilters(countQb, columnFilters);
        if (q) {
            countQb.andWhere('squad.name ILIKE :q', { q: `%${q}%` });
        }
        const total = await countQb.getCount();

        qb.offset((page - 1) * limit).limit(limit);

        const rawData = await qb.getRawAndEntities();

        // Enrich with member count
        const data = rawData.entities.map((squad, index) => ({
            ...squad,
            membersCount: parseInt(rawData.raw[index]?.membersCount || '0', 10),
        }));

        return {
            data: data as any,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    async findSquadById(id: string): Promise<Squad> {
        const squad = await this.squadRepository.findOne({
            where: { id },
            relations: ['members', 'members.user'],
        });

        if (!squad) {
            throw new NotFoundException('Squad not found');
        }

        return squad;
    }

    async updateSquad(id: string, dto: UpdateSquadDto): Promise<Squad> {
        const squad = await this.findSquadById(id);
        const oldData = { ...squad };

        // Validar nome duplicado se estiver sendo alterado
        if (dto.name && dto.name.trim().toLowerCase() !== squad.name.trim().toLowerCase()) {
            const existing = await this.squadRepository.findOne({
                where: {
                    name: ILike(dto.name.trim()),
                    id: Not(id),
                },
            });

            if (existing) {
                throw new ConflictException('Squad with this name already exists');
            }
        }

        Object.assign(squad, dto);
        const updated = await this.squadRepository.save(squad);

        await this.auditService.logDataChange(
            'kanban_squads',
            id,
            'UPDATE',
            oldData,
            updated,
        );

        return updated;
    }

    async deleteSquad(id: string): Promise<void> {
        const squad = await this.findSquadById(id);

        await this.auditService.logDataChange(
            'kanban_squads',
            id,
            'DELETE',
            squad,
            null,
        );

        await this.squadRepository.remove(squad);
    }

    // ==================== MEMBERS ====================

    async getSquadMembers(squadId: string): Promise<SquadMember[]> {
        const squad = await this.findSquadById(squadId);
        return squad.members;
    }

    async addMember(squadId: string, dto: AddMemberDto): Promise<SquadMember> {
        // Verificar se squad existe
        await this.findSquadById(squadId);

        // Verificar se usuário existe
        const user = await this.userRepository.findOne({
            where: { id: dto.userId },
        });

        if (!user) {
            throw new NotFoundException('User not found');
        }

        // Verificar se já é membro
        const existingMember = await this.squadMemberRepository.findOne({
            where: { squadId, userId: dto.userId },
        });

        if (existingMember) {
            throw new ConflictException('User is already a member of this squad');
        }

        const member = this.squadMemberRepository.create({
            squadId,
            userId: dto.userId,
        });

        const saved = await this.squadMemberRepository.save(member);

        await this.auditService.logDataChange(
            'kanban_squad_members',
            saved.id,
            'INSERT',
            null,
            { squadId, userId: dto.userId, userName: user.fullName },
        );

        return saved;
    }

    async removeMember(squadId: string, userId: string): Promise<void> {
        const member = await this.squadMemberRepository.findOne({
            where: { squadId, userId },
            relations: ['user'],
        });

        if (!member) {
            throw new NotFoundException('Member not found in this squad');
        }

        await this.auditService.logDataChange(
            'kanban_squad_members',
            member.id,
            'DELETE',
            { squadId, userId, userName: member.user?.fullName },
            null,
        );

        await this.squadMemberRepository.remove(member);
    }

    // ==================== CARD TYPES ====================

    async createCardType(dto: CreateCardTypeDto): Promise<CardType> {
        await this.findSquadById(dto.squadId);

        const cardType = this.cardTypeRepository.create(dto);
        const saved = await this.cardTypeRepository.save(cardType);

        await this.auditService.logDataChange(
            'kanban_card_types',
            saved.id,
            'INSERT',
            null,
            saved,
        );

        return saved;
    }

    async findAllCardTypesBySquad(squadId: string): Promise<CardType[]> {
        return this.cardTypeRepository.find({
            where: { squadId },
            order: { name: 'ASC' },
        });
    }

    async findCardTypeById(id: string): Promise<CardType> {
        const cardType = await this.cardTypeRepository.findOne({ where: { id } });
        if (!cardType) {
            throw new NotFoundException('Card Type not found');
        }
        return cardType;
    }

    async updateCardType(id: string, dto: UpdateCardTypeDto): Promise<CardType> {
        const cardType = await this.findCardTypeById(id);
        const oldData = { ...cardType };

        Object.assign(cardType, dto);
        const updated = await this.cardTypeRepository.save(cardType);

        await this.auditService.logDataChange(
            'kanban_card_types',
            id,
            'UPDATE',
            oldData,
            updated,
        );

        return updated;
    }

    async deleteCardType(id: string): Promise<void> {
        const cardType = await this.findCardTypeById(id);

        await this.auditService.logDataChange(
            'kanban_card_types',
            id,
            'DELETE',
            cardType,
            null,
        );

        await this.cardTypeRepository.remove(cardType);
    }

    // ==================== SPRINTS ====================

    async createSprint(squadId: string, dto: CreateSprintDto): Promise<Sprint> {
        // Verificar se squad existe
        await this.findSquadById(squadId);

        // Validar datas
        if (new Date(dto.startDate) >= new Date(dto.endDate)) {
            throw new BadRequestException('Start date must be before end date');
        }

        const sprint = this.sprintRepository.create({
            ...dto,
            squadId,
            isActive: false,
        });

        const saved = await this.sprintRepository.save(sprint);

        // Criar raia de Backlog automaticamente
        const backlogLane = this.laneRepository.create({
            name: 'Backlog',
            order: 0,
            isBacklog: true,
            sprintId: saved.id,
        });
        await this.laneRepository.save(backlogLane);

        // Copiar raias (se solicitado)
        if (dto.copyLanesFromSprintId || dto.copyLanesFromPrevious !== false) {
            let sourceSprintId = dto.copyLanesFromSprintId;

            // Se não informou ID, busca a última criada (comportamento "anterior")
            if (!sourceSprintId) {
                const previousSprint = await this.sprintRepository.findOne({
                    where: { squadId, id: Not(saved.id) },
                    order: { createdAt: 'DESC' },
                });
                if (previousSprint) sourceSprintId = previousSprint.id;
            }

            if (sourceSprintId) {
                const previousLanes = await this.laneRepository.find({
                    where: { sprintId: sourceSprintId, isBacklog: false },
                    order: { order: 'ASC' },
                });

                for (const lane of previousLanes) {
                    const newLane = this.laneRepository.create({
                        name: lane.name,
                        order: lane.order,
                        isBacklog: false,
                        sprintId: saved.id,
                    });
                    const savedLane = await this.laneRepository.save(newLane);

                    // Copy Automations
                    const automations = await this.automationService.findAllByLane(lane.id);
                    if (automations && automations.length > 0) {
                        for (const auto of automations) {
                            await this.automationService.create({
                                laneId: savedLane.id,
                                type: auto.type,
                                config: auto.config,
                            });
                        }
                    }
                }
            }
        }

        await this.auditService.logDataChange('kanban_sprints', saved.id, 'INSERT', null, saved);

        return saved;
    }

    async findSprintsBySquadId(squadId: string): Promise<Sprint[]> {
        return this.sprintRepository.find({
            where: { squadId },
            order: { startDate: 'DESC' },
        });
    }

    async findActiveSprint(squadId: string): Promise<Sprint | null> {
        return this.sprintRepository.findOne({
            where: { squadId, isActive: true },
        });
    }

    async findSprintById(id: string): Promise<Sprint> {
        const sprint = await this.sprintRepository.findOne({ where: { id } });
        if (!sprint) {
            throw new NotFoundException('Sprint not found');
        }
        return sprint;
    }

    async updateSprint(id: string, dto: UpdateSprintDto): Promise<Sprint> {
        const sprint = await this.findSprintById(id);
        const oldData = { ...sprint };

        if (dto.startDate && dto.endDate && new Date(dto.startDate) >= new Date(dto.endDate)) {
            throw new BadRequestException('Start date must be before end date');
        }

        Object.assign(sprint, dto);
        const updated = await this.sprintRepository.save(sprint);

        await this.auditService.logDataChange('kanban_sprints', id, 'UPDATE', oldData, updated);

        return updated;
    }

    async setActiveSprint(id: string): Promise<Sprint> {
        const sprint = await this.findSprintById(id);

        // Verificar se sprint não está encerrada
        if (sprint.status === SprintStatus.CLOSED) {
            throw new BadRequestException('Cannot activate a closed sprint');
        }

        // Desativar sprint anterior
        await this.sprintRepository.update(
            { squadId: sprint.squadId, isActive: true },
            { isActive: false, status: SprintStatus.OPEN }
        );

        // Ativar nova sprint
        sprint.isActive = true;
        sprint.status = SprintStatus.ACTIVE;
        const updated = await this.sprintRepository.save(sprint);

        await this.auditService.registerEvent({
            operation: 'SPRINT_ACTIVATED',
            moduleName: 'kanban',
            detail: { sprintId: id, sprintName: sprint.name, squadId: sprint.squadId },
        });

        return updated;
    }

    async deleteSprint(id: string): Promise<void> {
        const sprint = await this.findSprintById(id);

        await this.auditService.logDataChange('kanban_sprints', id, 'DELETE', sprint, null);

        await this.sprintRepository.remove(sprint);
    }

    async closeSprint(id: string, dto: CloseSprintDto): Promise<Sprint> {
        const sprint = await this.findSprintById(id);

        // Verificar se sprint já está encerrada
        if (sprint.status === SprintStatus.CLOSED) {
            throw new BadRequestException('Sprint is already closed');
        }

        const oldData = { ...sprint };

        // Encerrar sprint
        sprint.status = SprintStatus.CLOSED;
        sprint.isActive = false;

        const updated = await this.sprintRepository.save(sprint);

        // Se migrateCards = true e tivermos uma targetSprintId, migrar cards agora
        if (dto.migrateCards && dto.targetSprintId) {
            const lanes = await this.laneRepository.find({ where: { sprintId: id } });
            const laneIds = lanes.map(l => l.id);
            if (laneIds.length > 0) {
                const pendingCards = await this.cardRepository.createQueryBuilder('card')
                    .where('card.laneId IN (:...laneIds)', { laneIds })
                    .andWhere('card.status NOT IN (:...excludedStatuses)', { excludedStatuses: ['DONE', 'CANCELED'] })
                    .getMany();

                if (pendingCards.length > 0) {
                    await this.moveCardsToSprint(dto.targetSprintId, pendingCards.map(c => c.id));
                }
            }
        }
        await this.auditService.registerEvent({
            operation: 'SPRINT_CLOSED',
            moduleName: 'kanban',
            detail: {
                sprintId: id,
                sprintName: sprint.name,
                squadId: sprint.squadId,
                migrateCards: dto.migrateCards ?? false,
            },
        });

        await this.auditService.logDataChange('kanban_sprints', id, 'UPDATE', oldData, updated);

        return updated;
    }

    // ==================== LANES ====================

    async createLane(sprintId: string, dto: CreateLaneDto): Promise<Lane> {
        // Verificar se sprint existe
        await this.findSprintById(sprintId);

        // Calcular ordem se não fornecida
        let order = dto.order;
        if (order === undefined || order === null) {
            const maxOrderLane = await this.laneRepository.findOne({
                where: { sprintId },
                order: { order: 'DESC' },
            });
            order = (maxOrderLane?.order ?? -1) + 1;
        }

        const lane = this.laneRepository.create({
            ...dto,
            order,
            sprintId,
            isBacklog: false, // Backlog só é criado automaticamente
        });

        const saved = await this.laneRepository.save(lane);

        await this.auditService.logDataChange('kanban_lanes', saved.id, 'INSERT', null, saved);

        return saved;
    }

    async findLanesBySprintId(sprintId: string): Promise<Lane[]> {
        return this.laneRepository.find({
            where: { sprintId },
            order: { order: 'ASC' },
        });
    }

    async findLaneById(id: string): Promise<Lane> {
        const lane = await this.laneRepository.findOne({ where: { id } });
        if (!lane) {
            throw new NotFoundException('Lane not found');
        }
        return lane;
    }

    async updateLane(id: string, dto: UpdateLaneDto): Promise<Lane> {
        const lane = await this.findLaneById(id);
        const oldData = { ...lane };

        // Proteger raia de backlog
        if (lane.isBacklog && dto.name && !dto.name.toLowerCase().includes('backlog')) {
            throw new BadRequestException('Cannot rename Backlog lane to a non-backlog name');
        }

        Object.assign(lane, dto);
        const updated = await this.laneRepository.save(lane);

        await this.auditService.logDataChange('kanban_lanes', id, 'UPDATE', oldData, updated);

        return updated;
    }

    async deleteLane(id: string): Promise<void> {
        const lane = await this.findLaneById(id);

        // Proteger raia de backlog
        if (lane.isBacklog) {
            throw new BadRequestException('Cannot delete Backlog lane');
        }

        await this.auditService.logDataChange('kanban_lanes', id, 'DELETE', lane, null);

        await this.laneRepository.remove(lane);
    }

    async reorderLanes(sprintId: string, dto: ReorderLanesDto): Promise<Lane[]> {
        // Verificar se sprint existe
        await this.findSprintById(sprintId);

        for (const item of dto.lanes) {
            const lane = await this.laneRepository.findOne({
                where: { id: item.id, sprintId },
            });

            if (lane) {
                lane.order = item.order;
                await this.laneRepository.save(lane);
            }
        }

        return this.findLanesBySprintId(sprintId);
    }

    // ==================== CARDS ====================

    async createCard(laneId: string, dto: CreateCardDto, reporterId: string): Promise<Card> {
        const lane = await this.findLaneById(laneId);

        // Calcular ordem se não fornecida
        let order = dto.order;
        if (order === undefined || order === null) {
            const maxOrderCard = await this.cardRepository.findOne({
                where: { laneId },
                order: { order: 'DESC' },
            });
            order = (maxOrderCard?.order ?? -1) + 1;
        }

        const card = this.cardRepository.create({
            ...dto,
            laneId,
            reporterId,
            order,
            status: dto.status || 'TODO',
        });

        const saved = await this.cardRepository.save(card);

        await this.auditService.logDataChange('kanban_cards', saved.id, 'INSERT', null, saved);

        return saved;
    }

    async createCardAtTop(laneId: string, dto: CreateCardDto, reporterId: string): Promise<Card> {
        const lane = await this.findLaneById(laneId);

        // Incrementar a ordem de todos os cards existentes nesta raia
        await this.cardRepository
            .createQueryBuilder()
            .update(Card)
            .set({ order: () => '"order" + 1' })
            .where('laneId = :laneId', { laneId })
            .execute();

        const card = this.cardRepository.create({
            ...dto,
            laneId,
            reporterId,
            order: 1, // Sempre a primeira posição
            status: dto.status || 'TODO',
        });

        const saved = await this.cardRepository.save(card);

        // Registro de Auditoria detalhado confore contrato
        await this.auditService.registerEvent({
            operation: 'CARD_CREATED_AT_TOP',
            moduleName: 'kanban',
            detail: {
                cardId: saved.id,
                cardTitle: saved.title,
                laneId: laneId,
                laneName: lane.name,
                reporterId: reporterId,
                initialOrder: 1,
                action: 'New card inserted at top, existing cards shifted downstream'
            },
        });

        await this.auditService.logDataChange('kanban_cards', saved.id, 'INSERT', null, saved);

        return saved;
    }

    async findCardsBySquadId(squadId: string): Promise<Card[]> {
        return this.cardRepository.find({
            where: {
                lane: { sprint: { squadId: squadId } },
                status: Not('CANCELED'),
            },
            relations: ['lane', 'lane.sprint', 'type'],
            order: { order: 'ASC' }
        });
    }

    async findCardsByLaneId(laneId: string): Promise<Card[]> {
        return this.cardRepository.find({
            where: {
                laneId,
                status: Not('CANCELED'),
            },
            order: { order: 'ASC' },
            relations: ['assignee'],
        });
    }

    async findCardById(id: string): Promise<Card> {
        const card = await this.cardRepository.findOne({
            where: { id },
            relations: ['assignee', 'reporter', 'comments', 'comments.author', 'lane', 'lane.sprint', 'lane.sprint.squad', 'type'],
        });
        if (!card) {
            throw new NotFoundException('Card not found');
        }
        return card;
    }

    async updateCard(id: string, dto: UpdateCardDto, userId?: string): Promise<Card> {
        const card = await this.findCardById(id);
        const oldData = { ...card };

        // Se mudar de lane, reordenar os cards da lane antiga? 
        // Por simplificação no momento, apenas aceitamos a nova laneId e ordem.

        // Object.assign(card, dto); // Replacing with explicit assignment for safety
        if (dto.title !== undefined) card.title = dto.title;
        if (dto.description !== undefined) card.description = dto.description;
        if (dto.targetDate !== undefined) card.targetDate = dto.targetDate ? new Date(dto.targetDate) : null as any;
        if (dto.status !== undefined) card.status = dto.status;
        if (dto.points !== undefined) card.points = dto.points;
        if (dto.isCommunity !== undefined) card.isCommunity = dto.isCommunity;
        if (dto.assigneeId !== undefined) card.assigneeId = dto.assigneeId;
        if (dto.typeId !== undefined) card.typeId = dto.typeId;
        if (dto.parentId !== undefined) card.parentId = dto.parentId;
        if (dto.laneId !== undefined) {
            console.log(`[KanbanService] Updating card ${id} lane from ${card.laneId} to ${dto.laneId}`);
            card.laneId = dto.laneId;
            // Unset relation object to force TypeORM to use the ID column
            (card as any).lane = undefined;
        }
        if (dto.order !== undefined) card.order = dto.order;

        // Logic to update completedAt (Calculate BEFORE save)
        if (dto.status !== undefined || dto.laneId !== undefined) {
            const currentStatus = dto.status || card.status;
            if (currentStatus === 'DONE' && !oldData.completedAt) {
                card.completedAt = new Date();
            } else if (currentStatus !== 'DONE' && oldData.completedAt) {
                card.completedAt = null as any;
            }
        }

        console.log('UpdateCard Explicit Mapping Result:', { id: card.id, laneId: card.laneId, order: card.order });
        const updated = await this.cardRepository.save(card);

        // Execute automations if lane changed
        if (dto.laneId && dto.laneId !== oldData.laneId) {
            this.automationService.executeAutomations(updated, updated.laneId)
                .catch(err => console.error('Error executing automations:', err));
        }

        // Sanitize for Audit to prevent circular JSON error and keep it clean
        const sanitizeForAudit = (obj: any) => {
            const { lane, assignee, reporter, comments, ...rest } = obj;
            return rest;
        };

        await this.auditService.logDataChange(
            'kanban_cards',
            id,
            'UPDATE',
            sanitizeForAudit(oldData),
            sanitizeForAudit(updated)
        );

        // System Comments Logic
        if (userId) {
            if (oldData.status !== updated.status) {
                const user = await this.userRepository.findOne({ where: { id: userId } });
                const userName = user?.preferredName || user?.fullName || 'User';
                const msg = getKanbanTranslation('pt-BR', 'system.statusChanged')
                    .replace('{{user}}', userName)
                    .replace('{{old}}', oldData.status)
                    .replace('{{new}}', updated.status);

                await this.createCardComment(id, {
                    content: msg,
                    type: CommentType.PUBLIC
                }, userId);
            }

            if (oldData.laneId !== updated.laneId) {
                const user = await this.userRepository.findOne({ where: { id: userId } });
                const userName = user?.preferredName || user?.fullName || 'User';

                const oldLane = oldData.lane?.name || 'Previous Lane';
                const newLane = (await this.laneRepository.findOne({ where: { id: updated.laneId } }))?.name || 'New Lane';

                const msg = getKanbanTranslation('pt-BR', 'system.cardMoved')
                    .replace('{{user}}', userName)
                    .replace('{{old}}', oldLane)
                    .replace('{{new}}', newLane);

                await this.createCardComment(id, {
                    content: msg,
                    type: CommentType.PUBLIC
                }, userId);
            }
        }

        return updated;
    }

    async deleteCard(id: string): Promise<void> {
        const card = await this.cardRepository.findOne({
            where: { id },
            relations: ['lane'],
        });

        if (!card) {
            throw new NotFoundException('Card not found');
        }

        // Soft Delete Logic: Move to Backlog + Status CANCELED
        const backlogLane = await this.laneRepository.findOne({
            where: { sprintId: card.lane.sprintId, isBacklog: true },
        });

        if (backlogLane) {
            card.lane = backlogLane;
            card.laneId = backlogLane.id;
            card.status = 'CANCELED';

            const maxOrder = await this.cardRepository
                .createQueryBuilder('card')
                .where('card.laneId = :laneId', { laneId: backlogLane.id })
                .select('MAX(card.order)', 'max')
                .getRawOne();

            card.order = (maxOrder?.max || 0) + 1;
        } else {
            card.status = 'CANCELED';
        }

        const updatedCard = await this.cardRepository.save(card);
        await this.auditService.logDataChange(
            'kanban_cards',
            id,
            'UPDATE',
            { status: 'Soft-Delete' },
            updatedCard
        );
    }

    // ==================== COMMENTS ====================

    async createCardComment(cardId: string, dto: CreateCardCommentDto, authorId: string): Promise<CardComment> {
        await this.findCardById(cardId);

        const comment = this.cardCommentRepository.create({
            ...dto,
            cardId,
            authorId,
        });

        const saved = await this.cardCommentRepository.save(comment);

        await this.auditService.logDataChange('kanban_card_comments', saved.id, 'INSERT', null, saved);

        return saved;
    }

    async findCommentsByCardId(cardId: string, canViewInternal: boolean): Promise<CardComment[]> {
        const query: any = {
            where: { cardId },
            order: { createdAt: 'ASC' },
            relations: ['author'],
        };

        if (!canViewInternal) {
            query.where.type = CommentType.PUBLIC;
        }

        return this.cardCommentRepository.find(query);
    }



    // ==================== METRICS ====================

    async getSprintMetrics(sprintId: string) {
        const sprint = await this.sprintRepository.findOne({ where: { id: sprintId } });
        if (!sprint) throw new NotFoundException('Sprint not found');

        const lanes = await this.laneRepository.find({ where: { sprintId } });
        const laneIds = lanes.map(l => l.id);

        let cards: Card[] = [];
        if (laneIds.length > 0) {
            cards = await this.cardRepository.createQueryBuilder('card')
                .where('card.laneId IN (:...laneIds)', { laneIds })
                .getMany();
        }

        const backlogLaneIds = lanes.filter(l => l.isBacklog).map(l => l.id);
        const totalPoints = cards.reduce((acc, card) => {
            if (card.status === 'CANCELED') return acc;
            if (backlogLaneIds.includes(card.laneId)) return acc;
            return acc + (card.points || 0);
        }, 0);
        const donePoints = cards.filter(c => c.status === 'DONE').reduce((acc, card) => acc + (card.points || 0), 0);
        const unscoredCards = cards.filter(c => c.points === 0).length;

        // Average Velocity (All Sprints of the Squad)
        const allSprints = await this.sprintRepository.find({
            where: { squadId: sprint.squadId }
        });

        const allSprintsIds = allSprints.map(s => s.id);
        let totalVelocity = 0;
        const sprintCount = allSprints.length;

        if (allSprintsIds.length > 0) {
            const allLanesResults = await this.laneRepository.find({
                where: { sprintId: In(allSprintsIds) }
            });
            const allLaneIds = allLanesResults.map(l => l.id);

            if (allLaneIds.length > 0) {
                const result = await this.cardRepository.createQueryBuilder('card')
                    .select('SUM(card.points)', 'sum')
                    .where('card.laneId IN (:...allLaneIds)', { allLaneIds })
                    .andWhere('card.status = :status', { status: 'DONE' })
                    .getRawOne();
                totalVelocity = Number(result.sum || 0);
            }
        }

        const averageSprintPoints = sprintCount > 0 ? Math.round(totalVelocity / sprintCount) : 0;

        // Burndown Calculation
        const startDate = new Date(sprint.startDate);
        const endDate = new Date(sprint.endDate);
        const today = new Date();
        const days: any[] = [];

        // Generate days array
        // Logic: Iterate from start date to end date
        const currentD = new Date(startDate);
        while (currentD <= endDate) {
            // Clone date to avoid reference issues
            const dayDate = new Date(currentD);
            // Ignore hours for comparison (end of day snapshot)
            dayDate.setHours(23, 59, 59, 999);

            const isFuture = dayDate > today;

            // 1. Calculate Scope at end of DayDate (Cards created before DayDate)
            const scopeCards = cards.filter(c => new Date(c.createdAt) <= dayDate);
            const scopePoints = scopeCards.reduce((acc, c) => acc + (c.points || 0), 0);

            // 2. Calculate Completed Points at end of DayDate
            const completedCards = scopeCards.filter(c => c.completedAt && new Date(c.completedAt) <= dayDate);
            const completedPoints = completedCards.reduce((acc, c) => acc + (c.points || 0), 0);

            const remaining = scopePoints - completedPoints;

            // Ideal Line (Simple Linear: Start=TotalScopeAtDay0, End=0)
            const day0Cards = cards.filter(c => new Date(c.createdAt) <= startDate);
            const startPoints = day0Cards.reduce((acc, c) => acc + (c.points || 0), 0);

            const totalDuration = endDate.getTime() - startDate.getTime();
            const elapsed = dayDate.getTime() - startDate.getTime();
            // Handle division by zero if duration is 0
            const progress = totalDuration > 0 ? Math.max(0, Math.min(1, elapsed / totalDuration)) : 1;
            const ideal = startPoints * (1 - progress);

            days.push({
                date: dayDate.toISOString(),
                ideal: Math.round(ideal),
                actual: isFuture ? null : remaining,
                scope: scopePoints
            });

            // Increment day
            currentD.setDate(currentD.getDate() + 1);
        }

        return {
            totalPoints,
            donePoints,
            unscoredCards,
            averageSprintPoints,
            burndown: days,
            sprintStatus: sprint.status
        };
    }

    // ==================== CHAT ====================

    async getSquadChat(squadId: string, sprintId?: string): Promise<ChatThreadItem[]> {
        // 1. Fetch Squad Messages
        const where: any = { squadId };
        if (sprintId) {
            where.sprintId = sprintId;
        } else {
            where.sprintId = null;
        }

        const messages = await this.squadMessageRepository.find({
            where,
            relations: ['author', 'replies', 'replies.author'],
            order: { createdAt: 'ASC' }
        });

        // 2. Fetch Cards for Sprint to act as threads
        let cards: Card[] = [];
        if (sprintId) {
            const lanes = await this.laneRepository.find({ where: { sprintId } });
            const laneIds = lanes.map(l => l.id);
            if (laneIds.length > 0) {
                cards = await this.cardRepository.createQueryBuilder('card')
                    .leftJoinAndSelect('card.lane', 'lane')
                    .leftJoinAndSelect('card.comments', 'comments', 'comments.type = :type', { type: 'PUBLIC' })
                    .leftJoinAndSelect('card.reporter', 'reporter')
                    .where('card.laneId IN (:...laneIds)', { laneIds })
                    .getMany();
            }
        }

        // 3. Unify
        // We structure them as "threads"
        const unified: ChatThreadItem[] = [
            ...messages.filter(m => !m.parentMessageId).map(m => ({
                type: 'MESSAGE' as const,
                id: m.id,
                content: m.content,
                createdAt: m.createdAt.toISOString(),
                author: m.author,
                replies: m.replies || [],
                data: m
            })),
            ...cards.map(c => ({
                type: 'CARD' as const,
                id: c.id,
                content: c.title,
                createdAt: c.createdAt.toISOString(),
                author: c.reporter,
                replies: [],
                commentsCount: c.comments?.length || 0,
                status: c.status,
                laneName: c.lane?.name,
                data: c
            }))
        ];

        return unified.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }

    async createSquadMessage(dto: CreateSquadMessageDto & { sprintId?: string }, authorId: string): Promise<SquadMessage> {
        const message = this.squadMessageRepository.create({
            ...dto,
            authorId
        });
        return this.squadMessageRepository.save(message);
    }

    async markChatRead(squadId: string, userId: string): Promise<void> {
        await this.squadMemberRepository.update(
            { squadId, userId },
            { lastReadChatAt: new Date() }
        );
    }

    async moveCardsToSprint(targetSprintId: string, cardIds?: string[]): Promise<void> {
        const targetSprint = await this.sprintRepository.findOne({
            where: { id: targetSprintId },
            relations: ['lanes']
        });
        if (!targetSprint) throw new NotFoundException('Target sprint not found');
        // if (targetSprint.status === SprintStatus.CLOSED) throw new BadRequestException('Target sprint is closed'); // User can move to active

        if (!cardIds || cardIds.length === 0) return;

        const cards = await this.cardRepository.findByIds(cardIds);
        const lanesMap = new Map<string, string>(); // Name -> NewLaneId

        targetSprint.lanes?.forEach(l => lanesMap.set(l.name, l.id));

        for (const card of cards) {
            // Filtro de segurança: Não mover cards finalizados ou cancelados
            if (['DONE', 'CANCELED'].includes(card.status)) continue;

            const currentLane = await this.laneRepository.findOne({ where: { id: card.laneId } });
            if (!currentLane) continue;

            let targetLaneId = lanesMap.get(currentLane.name);

            if (!targetLaneId) {
                // Create lane in target sprint if not exists
                const maxOrder = targetSprint.lanes?.reduce((max, l) => Math.max(max, l.order), 0) || 0;
                const newLane = await this.laneRepository.save({
                    name: currentLane.name,
                    sprintId: targetSprintId,
                    order: maxOrder + 1,
                    isBacklog: currentLane.isBacklog
                });
                targetLaneId = newLane.id;
                lanesMap.set(currentLane.name, newLane.id);
                if (targetSprint.lanes) targetSprint.lanes.push(newLane);
            }

            card.laneId = targetLaneId;
            await this.cardRepository.save(card);
        }
    }
}

