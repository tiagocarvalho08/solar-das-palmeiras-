import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LaneAutomation, AutomationType } from './entities/lane-automation.entity';
import { CreateLaneAutomationDto, UpdateLaneAutomationDto } from './dto';
import { Card } from './entities/card.entity';

@Injectable()
export class AutomationService {
    constructor(
        @InjectRepository(LaneAutomation)
        private automationRepository: Repository<LaneAutomation>,
    ) { }

    async create(dto: CreateLaneAutomationDto): Promise<LaneAutomation> {
        const automation = this.automationRepository.create(dto);
        return this.automationRepository.save(automation);
    }

    async findAllByLane(laneId: string): Promise<LaneAutomation[]> {
        return this.automationRepository.find({
            where: { laneId },
            order: { createdAt: 'DESC' },
        });
    }

    async update(id: string, dto: UpdateLaneAutomationDto): Promise<LaneAutomation> {
        const automation = await this.automationRepository.findOne({ where: { id } });
        if (!automation) throw new NotFoundException('Automation not found');

        Object.assign(automation, dto);
        return this.automationRepository.save(automation);
    }

    async delete(id: string): Promise<void> {
        const automation = await this.automationRepository.findOne({ where: { id } });
        if (automation) {
            await this.automationRepository.remove(automation);
        }
    }

    async executeAutomations(card: Card, targetLaneId: string) {
        const automations = await this.automationRepository.find({
            where: { laneId: targetLaneId, isActive: true },
        });

        for (const auto of automations) {
            try {
                switch (auto.type) {
                    case AutomationType.STATUS_CHANGE:
                        if (auto.config?.targetStatus) {
                            console.log(`[Automation] Changing status of card ${card.id} to ${auto.config.targetStatus}`);
                            // Atualiza status direto no banco para evitar loops infinitos de trigger se houvesse,
                            // mas aqui updateCard chama logDataChange. Se chamarmos updateCard de novo, cuidado.
                            // Melhor usar query builder ou repository simples.
                            await this.automationRepository.manager.getRepository(Card).update(card.id, {
                                status: auto.config.targetStatus
                            });
                        }
                        break;
                    case AutomationType.NOTIFICATION:
                        console.log(`[Automation] Sending Notification: ${JSON.stringify(auto.config)} for card ${card.title}`);
                        // Todo: Integrate with NotificationService
                        break;
                    case AutomationType.AI_UPDATE:
                        console.log(`[Automation] AI Agent Triggered: ${auto.config?.promptTemplate}`);
                        // Todo: Integrate with Gemini
                        break;
                }
            } catch (err) {
                console.error(`[Automation] Error executing automation ${auto.id}`, err);
            }
        }
    }
}
