import { Controller, Get, Post, Body, Query, Param, Patch, ParseUUIDPipe, UseInterceptors, UploadedFile, Request } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NotificationsService, CreateNotificationDto, SendNotificationDto } from './notifications.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiConsumes, ApiBearerAuth } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Notificações')
@Controller({ path: 'notifications', version: '1' })
@ApiBearerAuth()
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    @Post('send')
    @ApiOperation({ summary: 'Enviar notificação', description: 'Envia uma notificação multicanal, opcionalmente com anexo CSV para envio em massa.' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({ type: SendNotificationDto })
    @ApiResponse({ status: 201, description: 'Notificação enviada/agendada.' })
    @UseInterceptors(FileInterceptor('file'))
    send(@Body() dto: SendNotificationDto, @UploadedFile() file: any) {
        // Convert 'recursive' string to boolean if coming from FormData
        if (dto.recursive && typeof dto.recursive === 'string') {
            dto.recursive = dto.recursive === 'true';
        }
        return this.notificationsService.send(dto, file);
    }

    @Post()
    @ApiOperation({ summary: 'Criar notificação', description: 'Cria uma notificação simples diretamente.' })
    @ApiBody({ type: CreateNotificationDto })
    @ApiResponse({ status: 201, description: 'Notificação criada.' })
    create(@Body() createNotificationDto: CreateNotificationDto) {
        return this.notificationsService.create(createNotificationDto);
    }

    @Get()
    @ApiOperation({ summary: 'Listar notificações', description: 'Retorna o histórico de notificações do usuário autenticado.' })
    @ApiResponse({ status: 200, description: 'Lista de notificações.' })
    findAll(
        @Query() paginationDto: PaginationDto,
        @Request() req: any
    ) {
        if (!req.user || !req.user.id) {
            return { data: [], meta: { total: 0, page: 1, limit: paginationDto.limit, lastPage: 0 } };
        }
        return this.notificationsService.findAll(paginationDto, req.user.id);
    }

    @Get('unread-count')
    @ApiOperation({ summary: 'Contar não lidas', description: 'Retorna a quantidade de notificações não lidas do usuário autenticado.' })
    @ApiResponse({ status: 200, description: 'Contagem retornada.' })
    getUnreadCount(@Request() req: any) {
        if (!req.user || !req.user.id) {
            return { count: 0 };
        }
        return this.notificationsService.getUnreadCount(req.user.id);
    }

    @Patch(':id/read')
    @ApiOperation({ summary: 'Marcar como lida', description: 'Marca uma notificação específica como lida.' })
    @ApiParam({ name: 'id', description: 'ID da notificação' })
    @ApiResponse({ status: 200, description: 'Notificação atualizada.' })
    markAsRead(@Param('id', ParseUUIDPipe) id: string) {
        return this.notificationsService.markAsRead(id);
    }

    @Post('mark-all-read')
    @ApiOperation({ summary: 'Marcar todas como lidas', description: 'Marca todas as notificações do usuário autenticado como lidas.' })
    @ApiResponse({ status: 200, description: 'Todas marcadas como lidas.' })
    markAllAsRead(@Request() req: any) {
        return this.notificationsService.markAllAsRead(req.user.id);
    }
}
