import { Controller, Get, Post, Body, Query, Param, Patch, ParseUUIDPipe, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NotificationsService, CreateNotificationDto, SendNotificationDto } from './notifications.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Notificações')
@Controller({ path: 'notifications', version: '1' })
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
    @ApiOperation({ summary: 'Listar notificações', description: 'Retorna o histórico de notificações.' })
    @ApiResponse({ status: 200, description: 'Lista de notificações.' })
    findAll(
        @Query() paginationDto: PaginationDto,
        @Query('userId') userId?: string, // Allow overriding/forcing userId context manually if needed, or extract from JWT in real app
    ) {
        // In real app, extracting user from Request is better. 
        // For standard refactor, we keep parameters compatible or clean them.
        return this.notificationsService.findAll(paginationDto, userId);
    }

    @Get('unread-count')
    @ApiOperation({ summary: 'Contar não lidas', description: 'Retorna a quantidade de notificações não lidas de um usuário.' })
    @ApiQuery({ name: 'userId', required: false })
    @ApiResponse({ status: 200, description: 'Contagem retornada.' })
    getUnreadCount(@Query('userId') userId?: string) {
        return this.notificationsService.getUnreadCount(userId);
    }

    @Patch(':id/read')
    @ApiOperation({ summary: 'Marcar como lida', description: 'Marca uma notificação específica como lida.' })
    @ApiParam({ name: 'id', description: 'ID da notificação' })
    @ApiResponse({ status: 200, description: 'Notificação atualizada.' })
    markAsRead(@Param('id', ParseUUIDPipe) id: string) {
        return this.notificationsService.markAsRead(id);
    }

    @Post('mark-all-read')
    @ApiOperation({ summary: 'Marcar todas como lidas', description: 'Marca todas as notificações de um usuário como lidas.' })
    @ApiBody({ schema: { type: 'object', properties: { userId: { type: 'string' } } } })
    @ApiResponse({ status: 200, description: 'Todas marcadas como lidas.' })
    markAllAsRead(@Body('userId') userId?: string) {
        return this.notificationsService.markAllAsRead(userId);
    }
}
