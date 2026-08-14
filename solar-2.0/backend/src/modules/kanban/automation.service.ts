import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { LaneAutomation, AutomationType } from './entities/lane-automation.entity';
import { CreateLaneAutomationDto, UpdateLaneAutomationDto } from './dto';
import { Card } from './entities/card.entity';
import { CardComment, CommentType } from './entities/card-comment.entity';
import { CardType } from './entities/card-type.entity';
import { Lane } from './entities/lane.entity';
import { User, UserStatus } from '../users/user.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import { AuditService } from '../audit/audit.service';
import * as bcrypt from 'bcryptjs';
import { getKanbanTranslation } from './kanban.i18n';

// ==================== INTERFACES ====================

/** Interface for AI New Cards Payload */
interface AiNewCardsPayload {
    cards: AiCardItem[];
}

/** Interface for each card item returned by AI */
interface AiCardItem {
    title: string;
    type: string;           // Name of the card type
    lane: string;           // Name of the lane
    description?: string;
    comments: string[];     // List of comment strings
    status: string;         // TODO, DOING, DONE, CANCELED, BACKLOG
    points: number;
    isCommunity: boolean;
}

/** Valid statuses for cards */
const VALID_STATUSES = ['TODO', 'DOING', 'DONE', 'CANCELED', 'BACKLOG'];

/** Maximum comments per card */
const MAX_COMMENTS_PER_CARD = 5;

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
        @InjectRepository(Card)
        private cardRepository: Repository<Card>,
        @InjectRepository(CardType)
        private cardTypeRepository: Repository<CardType>,
        @InjectRepository(Lane)
        private laneRepository: Repository<Lane>,
        private configService: ConfigurationService,
        private auditService: AuditService,
        private dataSource: DataSource,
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
            this.auditService.registerEvent({
                operation: 'AI_AGENT_REQUEST',
                moduleName: 'kanban',
                detail: { cardId: card.id, model, targetField: config.targetField, prompt: prompt.substring(0, 500) }
            }).catch(() => { });

            // 4. Pre-process Update (Assign to DumontIA, Status DOING, Initial Comment)
            const botUser = await this.getOrCreateDumontIA();

            // 4.1 Update Card Status and Assignee
            await this.automationRepository.manager.getRepository(Card).update(card.id, {
                status: 'DOING',
                assigneeId: botUser.id
            });
            this.logger.log(`[Automation] Card ${card.id} updated: Status=DOING, Assignee=DumontIA`);

            // Determine target field
            const targetField = config.targetField || 'chat';

            // 4.2 Add Initial Comment based on target field
            const initialMessage = targetField === 'newCards'
                ? getKanbanTranslation('pt-BR', 'automation.creatingNewCards')
                : getKanbanTranslation('pt-BR', 'automation.analyzing');

            await this.commentRepository.save({
                content: initialMessage,
                type: CommentType.PUBLIC,
                cardId: card.id,
                authorId: botUser.id,
            });
            this.logger.log(`[Automation] Initial AI comment posted.`);

            // 5. Build system prompt based on target field
            let systemPrompt = 'You are a helpful project management assistant named DumontIA. You can use markdown to format your response.';
            if (targetField === 'newCards') {
                systemPrompt = `You are a helpful project management assistant named DumontIA. 
You can explain your reasoning in text and then provide the data.
HOWEVER, you MUST include a valid JSON block in your response using the following format:
{
  "cards": [
    {
      "title": "Card title",
      "type": "Type name",
      "lane": "Lane name",
      "description": "Card description",
      "comments": ["Comment 1", "Comment 2"],
      "status": "TODO",
      "points": 3,
      "isCommunity": false
    }
  ]
}
- "status" must be one of: TODO, DOING, DONE, CANCELED, BACKLOG
- "points" must be a non-negative number
- "isCommunity" must be a boolean
- "comments" must be an array of strings (can be empty)
- "lane" must match an existing lane name in the sprint
- IMPORTANT: Ensure the JSON is valid. If you provide explanation text, put the JSON block at the end.`;
            }

            // 6. Call OpenAI
            const response = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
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
                this.logger.log(`[Automation] AI Reply received: ${reply.substring(0, 100)}...`);

                if (targetField === 'newCards') {
                    // Handle New Cards creation
                    await this.executeAiNewCards(card, reply, botUser);
                } else if (targetField === 'chat') {
                    // 5a. Post as Comment from DumontIA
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

                    // 5c. Always post AI response as Internal Comment for audit (preserving full text + JSON)
                    await this.commentRepository.save({
                        content: `🤖 **AI Response (${targetField}):**\n\n${reply}`,
                        type: CommentType.INTERNAL,
                        cardId: card.id,
                        authorId: botUser.id,
                    });
                }
            }
        } catch (err) {
            this.logger.error('[Automation] Failed to execute AI Agent', err);
            this.auditService.registerEvent({
                operation: 'AI_AGENT_ERROR',
                moduleName: 'kanban',
                detail: { cardId: card.id, error: err.message }
            }).catch(() => { });
        }
    }

    /**
     * Executes the AI New Cards creation flow
     * Creates child cards from the AI response with comments
     */
    private async executeAiNewCards(parentCard: Card, aiReply: string, botUser: User): Promise<void> {
        // 0. Log AI Raw Response immediately (independent of transaction)
        try {
            await this.commentRepository.save({
                content: `🤖 **AI Raw Response:**\n\n${aiReply}`,
                type: CommentType.INTERNAL,
                cardId: parentCard.id,
                authorId: botUser.id,
            });
        } catch (e) {
            this.logger.error('Failed to save AI raw response log', e);
        }

        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            // 1. Parse and validate JSON (using extraction helper)
            let payload: AiNewCardsPayload;
            const jsonString = this.extractJson(aiReply);

            if (!jsonString) {
                throw new Error('No valid JSON found in AI response');
            }

            try {
                payload = JSON.parse(jsonString);
            } catch (parseError) {
                this.logger.error('[Automation] Failed to parse AI JSON response', parseError);
                await this.postFailureComment(parentCard.id, botUser.id, 'newCardsFailed');
                await this.auditService.registerEvent({
                    operation: 'AI_NEW_CARDS_FAILED',
                    moduleName: 'kanban',
                    detail: {
                        parentCardId: parentCard.id,
                        reason: 'JSON parse error',
                        rawResponse: aiReply.substring(0, 1000),
                    },
                });
                return;
            }

            // 2. Validate payload structure
            if (!payload.cards || !Array.isArray(payload.cards)) {
                this.logger.error('[Automation] Invalid payload structure: cards is not an array');
                await this.postFailureComment(parentCard.id, botUser.id, 'newCardsFailed');
                await this.auditService.registerEvent({
                    operation: 'AI_NEW_CARDS_FAILED',
                    moduleName: 'kanban',
                    detail: {
                        parentCardId: parentCard.id,
                        reason: 'cards is not an array',
                    },
                });
                return;
            }

            // 3. Get max cards limit from configuration
            const maxCardsConfigValue = await this.configService.getValue('kanban', 'ai_max_cards_per_execution');
            const maxCards = parseInt(maxCardsConfigValue as string) || 10;

            // 4. Trim cards if exceeds limit
            let cardsToCreate = payload.cards;
            let limitExceeded = false;
            if (cardsToCreate.length > maxCards) {
                cardsToCreate = cardsToCreate.slice(0, maxCards);
                limitExceeded = true;
                this.logger.warn(`[Automation] Cards limit exceeded. Trimming to ${maxCards} cards.`);
            }

            // 5. Load parent card with lane and sprint info
            const parentCardWithRelations = await queryRunner.manager.findOne(Card, {
                where: { id: parentCard.id },
                relations: ['lane', 'lane.sprint', 'lane.sprint.squad'],
            });

            if (!parentCardWithRelations || !parentCardWithRelations.lane?.sprint) {
                throw new Error('Parent card lane or sprint not found');
            }

            const sprintId = parentCardWithRelations.lane.sprintId;
            const squadId = parentCardWithRelations.lane.sprint.squadId;

            // 6. Pre-fetch all lanes for this sprint
            const sprintLanes = await queryRunner.manager.find(Lane, {
                where: { sprintId },
            });
            const lanesByName = new Map<string, Lane>();
            sprintLanes.forEach(lane => {
                lanesByName.set(lane.name.toLowerCase(), lane);
            });

            // 7. Pre-fetch all card types for this squad
            const squadCardTypes = await queryRunner.manager.find(CardType, {
                where: { squadId },
            });
            const cardTypesByName = new Map<string, CardType>();
            squadCardTypes.forEach(ct => {
                cardTypesByName.set(ct.name.toLowerCase(), ct);
            });

            // 8. Validate all cards before creating any
            const validationErrors: string[] = [];
            for (let i = 0; i < cardsToCreate.length; i++) {
                const cardItem = cardsToCreate[i];
                const errors = this.validateCardItem(cardItem, lanesByName, i);
                validationErrors.push(...errors);
            }

            if (validationErrors.length > 0) {
                this.logger.error(`[Automation] Validation errors: ${validationErrors.join(', ')}`);
                await this.postFailureComment(parentCard.id, botUser.id, 'newCardsValidationError');
                await this.auditService.registerEvent({
                    operation: 'AI_NEW_CARDS_FAILED',
                    moduleName: 'kanban',
                    detail: {
                        parentCardId: parentCard.id,
                        reason: 'Validation errors',
                        errors: validationErrors,
                    },
                });
                await queryRunner.rollbackTransaction();
                return;
            }

            // 9. Create cards atomically
            const createdCards: Card[] = [];

            for (const cardItem of cardsToCreate) {
                // Find or create CardType
                let cardType = cardTypesByName.get(cardItem.type.toLowerCase());
                if (!cardType) {
                    // Create new card type
                    cardType = queryRunner.manager.create(CardType, {
                        name: cardItem.type,
                        color: this.generateRandomColor(),
                        squadId: squadId,
                    });
                    cardType = await queryRunner.manager.save(CardType, cardType);
                    cardTypesByName.set(cardItem.type.toLowerCase(), cardType);
                    this.logger.log(`[Automation] Created new CardType: ${cardItem.type}`);
                }

                // Find lane
                const lane = lanesByName.get(cardItem.lane.toLowerCase());
                if (!lane) {
                    // This should not happen due to validation, but just in case
                    this.logger.error(`[Automation] Lane not found: ${cardItem.lane}`);
                    throw new Error(`Lane not found: ${cardItem.lane}`);
                }

                // Get current max order and put new card at the beginning (order 0)
                // Move all existing cards down by 1
                await queryRunner.manager.increment(
                    Card,
                    { laneId: lane.id },
                    'order',
                    1
                );

                // Create the card
                const newCard = queryRunner.manager.create(Card, {
                    title: cardItem.title,
                    description: cardItem.description || '',
                    status: cardItem.status.toUpperCase(),
                    points: Math.max(0, cardItem.points || 0),
                    isCommunity: Boolean(cardItem.isCommunity),
                    laneId: lane.id,
                    typeId: cardType.id,
                    parentId: parentCard.id,
                    reporterId: botUser.id,
                    order: 0, // Insert at the beginning
                });

                const savedCard = await queryRunner.manager.save(Card, newCard);
                createdCards.push(savedCard);

                // Create comments for this card (limit to MAX_COMMENTS_PER_CARD)
                const commentsToCreate = (cardItem.comments || []).slice(0, MAX_COMMENTS_PER_CARD);
                for (const commentText of commentsToCreate) {
                    if (typeof commentText === 'string' && commentText.trim()) {
                        const comment = queryRunner.manager.create(CardComment, {
                            content: commentText.trim(),
                            type: CommentType.PUBLIC,
                            cardId: savedCard.id,
                            authorId: botUser.id,
                        });
                        await queryRunner.manager.save(CardComment, comment);
                    }
                }

                this.logger.log(`[Automation] Created card: ${savedCard.title} with ${commentsToCreate.length} comments`);
            }

            // 10. Commit transaction
            await queryRunner.commitTransaction();

            // 11. Post success comment on parent card
            let successMessage = getKanbanTranslation('pt-BR', 'automation.newCardsCreated')
                .replace('{{count}}', String(createdCards.length));

            if (limitExceeded) {
                const limitMessage = getKanbanTranslation('pt-BR', 'automation.maxCardsExceeded')
                    .replace(/\{\{max\}\}/g, String(maxCards));
                successMessage += `\n\n⚠️ ${limitMessage}`;
            }

            await this.commentRepository.save({
                content: successMessage,
                type: CommentType.PUBLIC,
                cardId: parentCard.id,
                authorId: botUser.id,
            });



            // 12. Register audit success
            await this.auditService.registerEvent({
                operation: 'AI_NEW_CARDS_CREATED',
                moduleName: 'kanban',
                detail: {
                    parentCardId: parentCard.id,
                    cardsCreated: createdCards.length,
                    cardIds: createdCards.map(c => c.id),
                    limitExceeded,
                },
            });

            this.logger.log(`[Automation] Successfully created ${createdCards.length} child cards for parent ${parentCard.id}`);

        } catch (err) {
            await queryRunner.rollbackTransaction();
            this.logger.error('[Automation] Failed to create new cards from AI', err);

            await this.postFailureComment(parentCard.id, botUser.id, 'newCardsFailed');
            await this.auditService.registerEvent({
                operation: 'AI_NEW_CARDS_FAILED',
                moduleName: 'kanban',
                detail: {
                    parentCardId: parentCard.id,
                    reason: err.message,
                },
            });
        } finally {
            await queryRunner.release();
        }
    }

    /**
     * Validates a single card item from the AI payload
     */
    private validateCardItem(item: AiCardItem, lanesByName: Map<string, Lane>, index: number): string[] {
        const errors: string[] = [];
        const prefix = `Card[${index}]`;

        // Title is required
        if (!item.title || typeof item.title !== 'string' || !item.title.trim()) {
            errors.push(`${prefix}: title is required`);
        }

        // Type is required
        if (!item.type || typeof item.type !== 'string') {
            errors.push(`${prefix}: type is required`);
        }

        // Lane is required and must exist
        if (!item.lane || typeof item.lane !== 'string') {
            errors.push(`${prefix}: lane is required`);
        } else if (!lanesByName.has(item.lane.toLowerCase())) {
            errors.push(`${prefix}: lane "${item.lane}" not found in sprint`);
        }

        // Status must be valid
        if (!item.status || !VALID_STATUSES.includes(item.status.toUpperCase())) {
            errors.push(`${prefix}: status must be one of ${VALID_STATUSES.join(', ')}`);
        }

        // Points must be numeric and non-negative
        if (item.points !== undefined && item.points !== null) {
            if (typeof item.points !== 'number' || item.points < 0) {
                errors.push(`${prefix}: points must be a non-negative number`);
            }
        }

        // isCommunity must be boolean
        if (item.isCommunity !== undefined && typeof item.isCommunity !== 'boolean') {
            errors.push(`${prefix}: isCommunity must be a boolean`);
        }

        // Comments must be an array
        if (item.comments !== undefined && !Array.isArray(item.comments)) {
            errors.push(`${prefix}: comments must be an array`);
        }

        return errors;
    }

    /**
     * Posts a failure comment on the card
     */
    private async postFailureComment(cardId: string, authorId: string, messageKey: string): Promise<void> {
        try {
            const message = getKanbanTranslation('pt-BR', `automation.${messageKey}`);
            await this.commentRepository.save({
                content: `❌ ${message}`,
                type: CommentType.PUBLIC,
                cardId,
                authorId,
            });
        } catch (err) {
            this.logger.error('[Automation] Failed to post failure comment', err);
        }
    }

    /**
     * Generates a random hex color for new card types
     */
    private generateRandomColor(): string {
        const colors = [
            '#3B82F6', // Blue
            '#10B981', // Green
            '#F59E0B', // Amber
            '#EF4444', // Red
            '#8B5CF6', // Purple
            '#EC4899', // Pink
            '#06B6D4', // Cyan
            '#F97316', // Orange
        ];
        return colors[Math.floor(Math.random() * colors.length)];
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

    /**
     * Extracts the first JSON object from a string
     * Useful when AI returns text explanation followed by JSON
     */
    private extractJson(input: string): string | null {
        try {
            // Priority 1: Check for markdown code blocks
            const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)```/i;
            const match = input.match(codeBlockRegex);
            if (match && match[1]) {
                return match[1].trim();
            }

            // Priority 2: Find the first '{' and last '}'
            const firstBrace = input.indexOf('{');
            const lastBrace = input.lastIndexOf('}');

            if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                return input.substring(firstBrace, lastBrace + 1);
            }

            return null;
        } catch (e) {
            this.logger.error('Error extracting JSON from string', e);
            return null;
        }
    }
}
