import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Req, ForbiddenException, Version } from '@nestjs/common';
import { KanbanService } from './kanban.service';
import { CreateCardDto, UpdateCardDto, CreateCardCommentDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';

import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@Controller('kanban')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CardController {
    constructor(private readonly kanbanService: KanbanService) { }

    @Post('lanes/:laneId/cards')
    @RequirePermissions('kanban_create_card')
    async createCard(
        @Param('laneId') laneId: string,
        @Body() dto: CreateCardDto,
        @Req() req: any,
    ) {
        return this.kanbanService.createCard(laneId, dto, req.user.id);
    }

    @Version('2')
    @Post('lanes/:laneId/cards')
    @RequirePermissions('kanban_create_card_at_top')
    async createCardV2(
        @Param('laneId') laneId: string,
        @Body() dto: CreateCardDto,
        @Req() req: any,
    ) {
        return this.kanbanService.createCardAtTop(laneId, dto, req.user.id);
    }

    @Get('squads/:squadId/cards')
    @RequirePermissions('kanban_view')
    async getCardsBySquad(@Param('squadId') squadId: string) {
        return this.kanbanService.findCardsBySquadId(squadId);
    }

    @Get('lanes/:laneId/cards')
    @RequirePermissions('kanban_view')
    async getCardsByLane(@Param('laneId') laneId: string) {
        return this.kanbanService.findCardsByLaneId(laneId);
    }

    @Get('cards/:id')
    @RequirePermissions('kanban_view')
    async getCardById(@Param('id') id: string) {
        return this.kanbanService.findCardById(id);
    }

    @Patch('cards/:id')
    @RequirePermissions('kanban_edit')
    async updateCard(@Param('id') id: string, @Body() dto: UpdateCardDto, @Req() req: any) {
        return this.kanbanService.updateCard(id, dto, req.user?.id);
    }

    @Delete('cards/:id')
    @RequirePermissions('kanban_edit')
    async deleteCard(@Param('id') id: string) {
        return this.kanbanService.deleteCard(id);
    }

    // Comentários
    @Post('cards/:id/comments')
    @RequirePermissions('kanban_view') // View is enough to comment publicly, but check internal below
    async addComment(
        @Param('id') id: string,
        @Body() dto: CreateCardCommentDto,
        @Req() req: any,
    ) {
        if (dto.type === 'INTERNAL' && !req.user.permissions?.includes('kanban_private_chat') && !req.user.permissions?.includes('kanban_edit')) {
            throw new ForbiddenException('You do not have permission to post internal notes');
        }
        return this.kanbanService.createCardComment(id, dto, req.user.id);
    }

    @Get('cards/:id/comments')
    @RequirePermissions('kanban_view')
    async getComments(@Param('id') id: string, @Req() req: any) {

        const canViewInternal = req.user.permissions?.includes('kanban_private_chat') || req.user.permissions?.includes('kanban_edit');
        return this.kanbanService.findCommentsByCardId(id, canViewInternal);
    }
}
