import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { KanbanService } from './kanban.service';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
import { CloseSprintDto } from './dto/close-sprint.dto';
import { Sprint } from './entities/sprint.entity';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Kanban - Sprints')
@ApiBearerAuth()
@Controller({ version: '1' })
export class SprintController {
    constructor(private readonly kanbanService: KanbanService) { }

    @Post('kanban/squads/:squadId/sprints')
    @RequirePermissions({ 'POST': 'kanban_manage_sprints' })
    @ApiOperation({ summary: 'Criar uma nova sprint' })
    @ApiResponse({ status: 201, description: 'Sprint criada com sucesso', type: Sprint })
    async createSprint(
        @Param('squadId', ParseUUIDPipe) squadId: string,
        @Body() dto: CreateSprintDto,
    ): Promise<Sprint> {
        return this.kanbanService.createSprint(squadId, dto);
    }

    @Get('kanban/squads/:squadId/sprints')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Listar sprints de uma squad' })
    @ApiResponse({ status: 200, description: 'Lista de sprints' })
    async findSprintsBySquadId(
        @Param('squadId', ParseUUIDPipe) squadId: string,
    ): Promise<Sprint[]> {
        return this.kanbanService.findSprintsBySquadId(squadId);
    }

    @Get('kanban/squads/:squadId/sprints/active')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Obter sprint ativa de uma squad' })
    @ApiResponse({ status: 200, description: 'Sprint ativa', type: Sprint })
    async findActiveSprint(
        @Param('squadId', ParseUUIDPipe) squadId: string,
    ): Promise<Sprint | null> {
        return this.kanbanService.findActiveSprint(squadId);
    }

    @Get('kanban/sprints/:id')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Obter detalhes de uma sprint' })
    @ApiResponse({ status: 200, description: 'Detalhes da sprint', type: Sprint })
    @ApiResponse({ status: 404, description: 'Sprint não encontrada' })
    async findSprintById(@Param('id', ParseUUIDPipe) id: string): Promise<Sprint> {
        return this.kanbanService.findSprintById(id);
    }

    @Patch('kanban/sprints/:id')
    @RequirePermissions({ 'PATCH': 'kanban_manage_sprints' })
    @ApiOperation({ summary: 'Atualizar uma sprint' })
    @ApiResponse({ status: 200, description: 'Sprint atualizada', type: Sprint })
    @ApiResponse({ status: 404, description: 'Sprint não encontrada' })
    async updateSprint(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSprintDto,
    ): Promise<Sprint> {
        return this.kanbanService.updateSprint(id, dto);
    }

    @Patch('kanban/sprints/:id/activate')
    @RequirePermissions({ 'PATCH': 'kanban_manage_sprints' })
    @ApiOperation({ summary: 'Ativar uma sprint' })
    @ApiResponse({ status: 200, description: 'Sprint ativada', type: Sprint })
    @ApiResponse({ status: 404, description: 'Sprint não encontrada' })
    async setActiveSprint(@Param('id', ParseUUIDPipe) id: string): Promise<Sprint> {
        return this.kanbanService.setActiveSprint(id);
    }

    @Patch('kanban/sprints/:id/close')
    @RequirePermissions({ 'PATCH': 'kanban_close_sprint' })
    @ApiOperation({ summary: 'Encerrar uma sprint' })
    @ApiResponse({ status: 200, description: 'Sprint encerrada', type: Sprint })
    @ApiResponse({ status: 404, description: 'Sprint não encontrada' })
    @ApiResponse({ status: 400, description: 'Sprint já está encerrada' })
    async closeSprint(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CloseSprintDto,
    ): Promise<Sprint> {
        return this.kanbanService.closeSprint(id, dto);
    }

    @Delete('kanban/sprints/:id')
    @RequirePermissions({ 'DELETE': 'kanban_manage_sprints' })
    @ApiOperation({ summary: 'Remover uma sprint' })
    @ApiResponse({ status: 200, description: 'Sprint removida' })
    @ApiResponse({ status: 404, description: 'Sprint não encontrada' })
    async deleteSprint(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.kanbanService.deleteSprint(id);
    }
    @Get('kanban/sprints/:id/metrics')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Obter métricas da sprint (Pontos, Velocity, Burndown)' })
    @ApiResponse({ status: 200, description: 'Métricas da sprint' })
    async getSprintMetrics(@Param('id', ParseUUIDPipe) id: string) {
        return this.kanbanService.getSprintMetrics(id);
    }

    @Post('kanban/sprints/:id/move-cards')
    @RequirePermissions({ 'POST': 'kanban_manage_sprints' })
    @ApiOperation({ summary: 'Mover cards para esta sprint' })
    @ApiResponse({ status: 200, description: 'Cards movidos com sucesso' })
    async moveCardsToSprint(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { cardIds?: string[] }
    ): Promise<void> {
        return this.kanbanService.moveCardsToSprint(id, body.cardIds);
    }
}

