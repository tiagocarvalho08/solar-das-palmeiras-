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
import { CreateLaneDto } from './dto/create-lane.dto';
import { UpdateLaneDto } from './dto/update-lane.dto';
import { ReorderLanesDto } from './dto/reorder-lanes.dto';
import { Lane } from './entities/lane.entity';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Kanban - Lanes')
@ApiBearerAuth()
@Controller({ version: '1' })
export class LaneController {
    constructor(private readonly kanbanService: KanbanService) { }

    @Post('kanban/sprints/:sprintId/lanes')
    @RequirePermissions({ 'POST': 'kanban_manage_lanes' })
    @ApiOperation({ summary: 'Criar uma nova raia' })
    @ApiResponse({ status: 201, description: 'Raia criada com sucesso', type: Lane })
    async createLane(
        @Param('sprintId', ParseUUIDPipe) sprintId: string,
        @Body() dto: CreateLaneDto,
    ): Promise<Lane> {
        return this.kanbanService.createLane(sprintId, dto);
    }

    @Get('kanban/sprints/:sprintId/lanes')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Listar raias de uma sprint' })
    @ApiResponse({ status: 200, description: 'Lista de raias' })
    async findLanesBySprintId(
        @Param('sprintId', ParseUUIDPipe) sprintId: string,
    ): Promise<Lane[]> {
        return this.kanbanService.findLanesBySprintId(sprintId);
    }

    @Get('kanban/lanes/:id')
    @RequirePermissions({ 'GET': 'kanban_view' })
    @ApiOperation({ summary: 'Obter detalhes de uma raia' })
    @ApiResponse({ status: 200, description: 'Detalhes da raia', type: Lane })
    @ApiResponse({ status: 404, description: 'Raia não encontrada' })
    async findLaneById(@Param('id', ParseUUIDPipe) id: string): Promise<Lane> {
        return this.kanbanService.findLaneById(id);
    }

    @Patch('kanban/lanes/:id')
    @RequirePermissions({ 'PATCH': 'kanban_manage_lanes' })
    @ApiOperation({ summary: 'Atualizar uma raia' })
    @ApiResponse({ status: 200, description: 'Raia atualizada', type: Lane })
    @ApiResponse({ status: 404, description: 'Raia não encontrada' })
    async updateLane(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateLaneDto,
    ): Promise<Lane> {
        return this.kanbanService.updateLane(id, dto);
    }

    @Delete('kanban/lanes/:id')
    @RequirePermissions({ 'DELETE': 'kanban_manage_lanes' })
    @ApiOperation({ summary: 'Remover uma raia' })
    @ApiResponse({ status: 200, description: 'Raia removida' })
    @ApiResponse({ status: 404, description: 'Raia não encontrada' })
    @ApiResponse({ status: 400, description: 'Não é possível remover a raia de Backlog' })
    async deleteLane(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.kanbanService.deleteLane(id);
    }

    @Patch('kanban/sprints/:sprintId/lanes/reorder')
    @RequirePermissions({ 'PATCH': 'kanban_manage_lanes' })
    @ApiOperation({ summary: 'Reordenar raias de uma sprint' })
    @ApiResponse({ status: 200, description: 'Raias reordenadas' })
    async reorderLanes(
        @Param('sprintId', ParseUUIDPipe) sprintId: string,
        @Body() dto: ReorderLanesDto,
    ): Promise<Lane[]> {
        return this.kanbanService.reorderLanes(sprintId, dto);
    }
}
