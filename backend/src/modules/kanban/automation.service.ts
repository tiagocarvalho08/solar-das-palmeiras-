import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LaneAutomation, AutomationType } from './entities/lane-automation.entity';
import { CreateLaneAutomationDto, UpdateLaneAutomationDto } from './dto';
import { Card } from './entities/card.entity';
import { CardComment, CommentType } from './entities/card-comment.entity';
import { User, UserStatus } from '../users/user.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import * as bcrypt from 'bcryptjs';
import { getKanbanTranslation } from './kanban.i18n';

@Injectable()
export class AutomationService {
    private readonly logger = new Logger(AutomationService.name);

    constructor(
        @InjectRepository(LaneAutomation)
        private automationRepository: Repository<LaneAutomation>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(CardComment)
        private commentRepository: Repository<CardComment>,
        private configService: ConfigurationService,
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
        this.logger.log(`[Automation] Checking automations for lane ${targetLaneId}`);
        const automations = await this.automationRepository.find({
            where: { laneId: targetLaneId, isActive: true },
        });

        if (automations.length === 0) {
            this.logger.log(`[Automation] No active automations found for lane ${targetLaneId}`);
            return;
        }

        for (const auto of automations) {
            try {
                this.logger.log(`[Automation] Executing automation ${auto.id} (Type: ${auto.type})`);
                switch (auto.type) {
                    case AutomationType.STATUS_CHANGE:
                        if (auto.config?.targetStatus) {
                            this.logger.log(`[Automation] Changing status of card ${card.id} to ${auto.config.targetStatus}`);
                            await this.automationRepository.manager.getRepository(Card).update(card.id, {
                                status: auto.config.targetStatus
                            });
                        }
                        break;
                    case AutomationType.NOTIFICATION:
                        this.logger.log(`[Automation] Sending Notification: ${JSON.stringify(auto.config)} for card ${card.title}`);
                        // Todo: Integrate with NotificationService
                        break;
                    case AutomationType.AI_UPDATE:
                        this.logger.log(`[Automation] AI Agent Triggered: ${auto.config?.promptTemplate}`);
                        await this.executeAiAgent(card, auto.config);
                        break;
                }
            } catch (err) {
                this.logger.error(`[Automation] Error executing automation ${auto.id}`, err);
            }
        }
    }

    private async executeAiAgent(card: Card, config: any) {
        try {
            // 1. Check if AI is enabled
            const aiEnabled = await this.configService.getValue('kanban', 'ai_enabled');
            if (!aiEnabled) {
                this.logger.warn('[Automation] AI execution skipped: AI is disabled in configuration.');
                return;
            }

            // 2. Get Config
            const apiKey = await this.configService.getValue('kanban', 'openai_api_key');
            const model = await this.configService.getValue('kanban', 'openai_model') || 'gpt-4o';
            const baseUrl = await this.configService.getValue('kanban', 'openai_base_url') || 'https://api.openai.com/v1';

            if (!apiKey) {
                this.logger.error('[Automation] AI execution failed: Missing OpenAI API Key.');
                return;
            }

            // 3. Prepare Prompt
            // Support both {{card.field}} and $cardField syntax
            let prompt = config.promptTemplate || '';
            prompt = prompt
                .replace(/\{\{card\.title\}\}/g, card.title)
                .replace(/\$cardTitle/g, card.title)
                .replace(/\{\{card\.description\}\}/g, card.description || '')
                .replace(/\$cardDescription/g, card.description || '')
                .replace(/\{\{card\.status\}\}/g, card.status)
                .replace(/\$cardStatus/g, card.status)
                .replace(/\{\{card\.points\}\}/g, String(card.points || 0))
                .replace(/\$cardPoints/g, String(card.points || 0));

            this.logger.log(`[Automation] Sending prompt to OpenAI (${model}): ${prompt.substring(0, 50)}...`);

            // 4. Pre-process Update (Assign to DumontIA, Status DOING, Initial Comment)
            const botUser = await this.getOrCreateDumontIA();

            // 4.1 Update Card Status and Assignee
            await this.automationRepository.manager.getRepository(Card).update(card.id, {
                status: 'DOING',
                assigneeId: botUser.id
            });
            this.logger.log(`[Automation] Card ${card.id} updated: Status=DOING, Assignee=DumontIA`);

            // 4.2 Add Initial Comment
            await this.commentRepository.save({
                content: getKanbanTranslation('pt-BR', 'automation.analyzing'),
                type: CommentType.PUBLIC,
                cardId: card.id,
                authorId: botUser.id,
            });
            this.logger.log(`[Automation] Initial AI comment posted.`);

            // 5. Call OpenAI
            const response = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: 'system', content: 'You are a helpful project management assistant named DumontIA.' },
                        { role: 'user', content: prompt }
                    ],
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                this.logger.error(`[Automation] OpenAI API Error: ${response.status} - ${errorText}`);
                return;
            }

            const data = await response.json();
            const reply = data.choices?.[0]?.message?.content;

            if (reply) {
                this.logger.log(`[Automation] AI Reply received: ${reply.substring(0, 50)}...`);

                const targetField = config.targetField || 'chat'; // Default to chat if not specified? Or maybe description? Let's use chat as it was the latest state.

                if (targetField === 'chat') {
                    // 5a. Post as Comment from DumontIA
                    // botUser is already fetched above
                    await this.commentRepository.save({
                        content: reply,
                        type: CommentType.PUBLIC,
                        cardId: card.id,
                        authorId: botUser.id,
                    });
                    this.logger.log(`[Automation] AI Reply posted as a comment by DumontIA.`);
                } else {
                    // 5b. Update Card Field
                    const updatePayload: any = {};
                    if (targetField === 'description') {
                        updatePayload.description = reply;
                    } else if (targetField === 'acceptanceCriteria') {
                        // Append to description as AC
                        const currentDesc = card.description || '';
                        const acTitle = getKanbanTranslation('pt-BR', 'automation.acceptanceCriteriaTitle');
                        updatePayload.description = `${currentDesc}\n\n${acTitle}\n${reply}`;
                    }

                    if (Object.keys(updatePayload).length > 0) {
                        await this.automationRepository.manager.getRepository(Card).update(card.id, updatePayload);
                        this.logger.log(`[Automation] Card updated with AI response (Field: ${targetField}).`);
                    }
                }
            }
        } catch (err) {
            this.logger.error('[Automation] Failed to execute AI Agent', err);
        }
    }

    private async getOrCreateDumontIA(): Promise<User> {
        let user = await this.userRepository.findOne({ where: { username: 'dumont.ia' } });
        if (!user) {
            this.logger.log('[Automation] DumontIA user not found. Creating...');
            user = this.userRepository.create({
                fullName: 'DumontIA',
                preferredName: 'DumontIA',
                username: 'dumont.ia',
                personalEmail: 'ai@dumont.system',
                primaryPhone: '0000000000',
                passwordHash: await bcrypt.hash('dumont_ai_secret_pass', 10),
                status: UserStatus.ACTIVE,
                emailVerified: true,
                allowProfileVisibility: true,
                allowEmailNotifications: false,
            });
            await this.userRepository.save(user);
        }
        return user;
    }
}
