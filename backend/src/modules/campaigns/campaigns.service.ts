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
