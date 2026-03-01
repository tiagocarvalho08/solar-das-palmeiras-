import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Campaign } from './campaign.entity';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignQueryDto } from './dto/campaign-query.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { AuditService } from '../audit/audit.service';
import { CampaignStatus } from './campaign-status.enum';

@Injectable()
export class CampaignsService {
    private readonly logger = new Logger(CampaignsService.name);

    constructor(
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,
        private readonly auditService: AuditService,
    ) { }

    private validateDates(startDate: Date, endDate: Date) {
        if (startDate > endDate) {
            throw new BadRequestException('A data de início não pode ser posterior à data de término.');
        }
    }

    async create(createCampaignDto: CreateCampaignDto, userId: string): Promise<Campaign> {
        const startDate = new Date(createCampaignDto.startDate);
        const endDate = new Date(createCampaignDto.endDate);
        this.validateDates(startDate, endDate);

        const campaign = this.campaignRepository.create({
            ...createCampaignDto,
            startDate,
            endDate,
        });

        const saved = await this.campaignRepository.save(campaign);

        await this.auditService.logDataChange(
            'campaigns_campaigns',
            saved.id,
            'INSERT',
            null,
            saved,
            { id: userId }
        );

        return saved;
    }

    async getVitrineCampaigns(queryDto: CampaignQueryDto): Promise<PaginatedResult<any>> {
        const { page = 1, limit = 20, q, status, sort, order = 'DESC' } = queryDto;

        const qb = this.campaignRepository.createQueryBuilder('campaign');

        // Seleciona os campos principais da campanha
        qb.select([
            'campaign.id as "id"',
            'campaign.name as "name"',
            'campaign.status as "status"',
            'campaign.type as "type"',
            'campaign.startDate as "startDate"',
            'campaign.endDate as "endDate"',
            'campaign.logoFileId as "logoFileId"',
            'campaign.color1 as "color1"',
            'campaign.color2 as "color2"',
            'campaign.color3 as "color3"',
            'campaign.createdAt as "createdAt"'
        ]);

        // Join com as importações da campanha (ativas) e as metas correspondentes
        qb.leftJoin('campaigns_goal_imports', 'imports', 'imports.campaign_id = campaign.id AND imports.is_active = true AND imports.deleted_at IS NULL');
        qb.leftJoin('campaigns_goals', 'goals', 'goals.import_id = imports.id AND goals.deleted_at IS NULL');

        // Conta participantes únicos
        qb.addSelect('COUNT(DISTINCT goals.participant_code)', 'participantsCount');

        // Calcula o progresso do faturamento/metas
        // Caso as strings sejam númericas válidas: SUM(score) / SUM(goal_value)
        qb.addSelect(`
            CASE 
                WHEN SUM(CAST(NULLIF(regexp_replace(goals.goal_value, '[^0-9.]', '', 'g'), '') AS NUMERIC)) > 0 
                THEN (SUM(CAST(NULLIF(regexp_replace(goals.score, '[^0-9.]', '', 'g'), '') AS NUMERIC)) / SUM(CAST(NULLIF(regexp_replace(goals.goal_value, '[^0-9.]', '', 'g'), '') AS NUMERIC))) * 100 
                ELSE 0 
            END
        `, 'targetProgress');

        qb.groupBy('campaign.id');

        if (q) {
            qb.andWhere('(campaign.name ILIKE :q OR campaign.description ILIKE :q)', { q: `%${q}%` });
        }

        if (status) {
            qb.andWhere('campaign.status = :status', { status });
        }

        if (sort) {
            // orderBy aceita colunas geradas no getRawMany usando alias sem aspas duplas,
            // mas o ideal é tratar o alias de orderBy com o TypeORM
            qb.orderBy(sort === 'createdAt' ? 'campaign.createdAt' : `"${sort}"`, order as any);
        } else {
            qb.orderBy('campaign.createdAt', 'DESC');
        }

        // Para paginação correta do groupBy + count no rawMany
        const totalRows = await qb.getCount();

        qb.offset((page - 1) * limit).limit(limit);

        const rawData = await qb.getRawMany();

        // Limpa os dados de retorno formatados e devolve no padrao
        const data = rawData.map(row => ({
            id: row.id,
            name: row.name,
            status: row.status,
            type: row.type,
            startDate: row.startDate,
            endDate: row.endDate,
            logoFileId: row.logoFileId,
            color1: row.color1,
            color2: row.color2,
            color3: row.color3,
            createdAt: row.createdAt,
            participantsCount: Number(row.participantsCount || 0),
            targetProgress: Number(row.targetProgress || 0)
        }));

        return {
            data,
            meta: {
                total: totalRows,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(totalRows / limit),
            },
        };
    }

    async findAll(queryDto: CampaignQueryDto): Promise<PaginatedResult<Campaign>> {
        const { page = 1, limit = 20, q, status, sort, order = 'DESC' } = queryDto;

        const qb = this.campaignRepository.createQueryBuilder('campaign');

        if (q) {
            qb.andWhere('(campaign.name ILIKE :q OR campaign.description ILIKE :q)', { q: `%${q}%` });
        }

        if (status) {
            qb.andWhere('campaign.status = :status', { status });
        }

        if (sort) {
            qb.orderBy(`campaign.${sort}`, order as any);
        } else {
            qb.orderBy('campaign.createdAt', 'DESC');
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

    async findOne(id: string): Promise<Campaign> {
        const campaign = await this.campaignRepository.findOne({
            where: { id },
            relations: ['bravoResponsible', 'clientUnit', 'clientResponsible'],
        });

        if (!campaign) {
            throw new NotFoundException('Campanha não encontrada.');
        }

        return campaign;
    }

    async update(id: string, updateCampaignDto: UpdateCampaignDto, userId: string): Promise<Campaign> {
        const campaign = await this.findOne(id);
        const oldData = { ...campaign };

        if (updateCampaignDto.startDate || updateCampaignDto.endDate) {
            const startDate = updateCampaignDto.startDate ? new Date(updateCampaignDto.startDate) : campaign.startDate;
            const endDate = updateCampaignDto.endDate ? new Date(updateCampaignDto.endDate) : campaign.endDate;
            this.validateDates(startDate, endDate);
        }

        Object.assign(campaign, updateCampaignDto);

        const updated = await this.campaignRepository.save(campaign);

        await this.auditService.logDataChange(
            'campaigns_campaigns',
            id,
            'UPDATE',
            oldData,
            updated,
            { id: userId }
        );

        return updated;
    }

    async updateStatus(id: string, status: CampaignStatus, userId: string): Promise<Campaign> {
        const campaign = await this.findOne(id);
        const oldData = { ...campaign };

        campaign.status = status;
        const updated = await this.campaignRepository.save(campaign);

        await this.auditService.registerEvent({
            operation: 'CAMPAIGN_STATUS_CHANGED',
            moduleName: 'campaigns',
            user: { id: userId },
            detail: {
                campaignId: id,
                oldStatus: oldData.status,
                newStatus: status
            }
        });

        await this.auditService.logDataChange(
            'campaigns_campaigns',
            id,
            'UPDATE',
            oldData,
            updated,
            { id: userId }
        );

        return updated;
    }

    async remove(id: string, userId: string): Promise<void> {
        const campaign = await this.findOne(id);

        await this.auditService.logDataChange(
            'campaigns_campaigns',
            id,
            'DELETE',
            campaign,
            null,
            { id: userId }
        );

        await this.campaignRepository.softRemove(campaign);
    }
}
