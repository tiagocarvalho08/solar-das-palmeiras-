import { Controller, Get, Post, Body, Query, Param, Patch, ParseUUIDPipe, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NotificationsService, CreateNotificationDto, SendNotificationDto } from './notifications.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiConsumes } from '@nestjs/swagger';

@ApiTags('Notificações')
@Controller('notifications')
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
    @ApiOperation({ summary: 'Listar notificações', description: 'Retorna o histórico de notificações de um usuário.' })
    @ApiQuery({ name: 'userId', required: false, description: 'Filtrar por ID do usuário' })
    @ApiQuery({ name: 'read', required: false, description: 'Filtrar por status de leitura (true/false)' })
    @ApiQuery({ name: 'limit', required: false, description: 'Limite de itens' })
    @ApiResponse({ status: 200, description: 'Lista de notificações.' })
    findAll(
        @Query('userId') userId?: string,
        @Query('read') read?: string, // 'true' or 'false'
        @Query('limit') limit?: number,
    ) {
        let isRead: boolean | undefined;
        if (read === 'true') isRead = true;
        if (read === 'false') isRead = false;

        // In a real app we would get userId from the Request (JWT)
        // For now allowing it as a query param for simplicity
        return this.notificationsService.findAll(userId, isRead, limit);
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
