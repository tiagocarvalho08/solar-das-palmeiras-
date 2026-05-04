import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Interaction, InteractionType } from '../entities/interaction.entity';

@Injectable()
export class InteractionsService {
    constructor(
        @InjectRepository(Interaction)
        private readonly interactionRepo: Repository<Interaction>,
    ) {}

    async findAllByLead(leadId: string): Promise<Interaction[]> {
        return this.interactionRepo.find({
            where: { leadId },
            order: { createdAt: 'DESC' }
        });
    }

    async create(leadId: string, data: { type: InteractionType, content: string, metadata?: any }): Promise<Interaction> {
        const interaction = this.interactionRepo.create({
            leadId,
            type: data.type,
            content: data.content,
            metadata: data.metadata
        });
        return this.interactionRepo.save(interaction);
    }
}
