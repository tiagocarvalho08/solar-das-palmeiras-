import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    ParseUUIDPipe,
    Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { KanbanService } from './kanban.service';
import { CreateSquadDto, UpdateSquadDto, AddMemberDto } from './dto';
import { CreateSquadMessageDto } from './dto/create-squad-message.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Squad } from './entities/squad.entity';
import { SquadMember } from './entities/squad-member.entity';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';

@ApiTags('Kanban')
@ApiBearerAuth()
@Controller({ path: 'kanban/squads', version: '1' })
export class KanbanController {
    constructor(private readonly kanbanService: KanbanService) { }

    // ==================== SQUADS ====================

    @Post()
    @ApiOperation({ summary: 'Criar uma nova squad' })
    @ApiResponse({ status: 201, description: 'Squad criada com sucesso', type: Squad })
    async createSquad(@Body() dto: CreateSquadDto): Promise<Squad> {
        return this.kanbanService.createSquad(dto);
    }

    @Get()
    @ApiOperation({ summary: 'Listar todas as squads' })
    @ApiResponse({ status: 200, description: 'Lista paginada de squads' })
    async findAllSquads(@Query() paginationDto: PaginationDto, @Req() req: any): Promise<PaginatedResult<Squad>> {
        // Se for uma requisição do Workspace, filtramos apenas as squads do usuário
        // Podemos usar um flag nas query params ou simplesmente sempre passar o userId e o serviço decide.
        // Dado o pedido "no workspace o combo de equipe deve filtrar as equipes que o usuário é integrante",
        // vamos garantir que o userId vá no filtro se solicitado.
        if (!paginationDto.filters) paginationDto.filters = {};
        paginationDto.filters.userId = req.user.id;

        return this.kanbanService.findAllSquads(paginationDto);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de uma squad' })
    @ApiResponse({ status: 200, description: 'Detalhes da squad', type: Squad })
    @ApiResponse({ status: 404, description: 'Squad não encontrada' })
    async findSquadById(@Param('id', ParseUUIDPipe) id: string): Promise<Squad> {
        return this.kanbanService.findSquadById(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar uma squad' })
    @ApiResponse({ status: 200, description: 'Squad atualizada', type: Squad })
    @ApiResponse({ status: 404, description: 'Squad não encontrada' })
    async updateSquad(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSquadDto,
    ): Promise<Squad> {
        return this.kanbanService.updateSquad(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remover uma squad' })
    @ApiResponse({ status: 200, description: 'Squad removida' })
    @ApiResponse({ status: 404, description: 'Squad não encontrada' })
    async deleteSquad(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.kanbanService.deleteSquad(id);
    }

    // ==================== MEMBERS ====================

    @Get(':id/members')
    @ApiOperation({ summary: 'Listar membros de uma squad' })
    @ApiResponse({ status: 200, description: 'Lista de membros' })
    async getSquadMembers(@Param('id', ParseUUIDPipe) id: string): Promise<SquadMember[]> {
        return this.kanbanService.getSquadMembers(id);
    }

    @Post(':id/members')
    @ApiOperation({ summary: 'Adicionar membro a uma squad' })
    @ApiResponse({ status: 201, description: 'Membro adicionado' })
    @ApiResponse({ status: 404, description: 'Squad ou usuário não encontrado' })
    @ApiResponse({ status: 409, description: 'Usuário já é membro desta squad' })
    async addMember(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: AddMemberDto,
    ): Promise<SquadMember> {
        return this.kanbanService.addMember(id, dto);
    }

    @Delete(':id/members/:userId')
    @ApiOperation({ summary: 'Remover membro de uma squad' })
    @ApiResponse({ status: 200, description: 'Membro removido' })
    @ApiResponse({ status: 404, description: 'Membro não encontrado nesta squad' })
    async removeMember(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('userId', ParseUUIDPipe) userId: string,
    ): Promise<void> {
        return this.kanbanService.removeMember(id, userId);
    }

    // ==================== CHAT ====================

    @Get(':id/chat')
    @ApiOperation({ summary: 'Obter chat unificado (Mensagens + Cards) da squad' })
    @ApiResponse({ status: 200, description: 'Lista unificada de mensagens e cards' })
    async getSquadChat(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('sprintId') sprintId?: string,
    ) {
        return this.kanbanService.getSquadChat(id, sprintId);
    }

    @Post(':id/chat')
    @ApiOperation({ summary: 'Enviar mensagem no chat da Squad' })
    @ApiResponse({ status: 201, description: 'Mensagem enviada' })
    async createSquadMessage(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: CreateSquadMessageDto,
        @Req() req: any,
    ) {
        dto.squadId = id; // Ensure squadId matches URL
        return this.kanbanService.createSquadMessage(dto, req.user.id);
    }
    @Post(':id/chat/read')
    @ApiOperation({ summary: 'Marcar chat como lido' })
    @ApiResponse({ status: 200, description: 'Chat marcado como lido' })
    async markChatRead(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: any,
    ) {
        return this.kanbanService.markChatRead(id, req.user.id);
    }
}
