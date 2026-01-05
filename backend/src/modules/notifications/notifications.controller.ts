import { Controller, Get, Post, Body, Query, Param, Patch, ParseUUIDPipe, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { NotificationsService, CreateNotificationDto, SendNotificationDto } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    @Post('send')
    @UseInterceptors(FileInterceptor('file'))
    send(@Body() dto: SendNotificationDto, @UploadedFile() file: any) {
        // Convert 'recursive' string to boolean if coming from FormData
        if (dto.recursive && typeof dto.recursive === 'string') {
            dto.recursive = dto.recursive === 'true';
        }
        return this.notificationsService.send(dto, file);
    }

    @Post()
    create(@Body() createNotificationDto: CreateNotificationDto) {
        return this.notificationsService.create(createNotificationDto);
    }

    @Get()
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
    getUnreadCount(@Query('userId') userId?: string) {
        return this.notificationsService.getUnreadCount(userId);
    }

    @Patch(':id/read')
    markAsRead(@Param('id', ParseUUIDPipe) id: string) {
        return this.notificationsService.markAsRead(id);
    }

    @Post('mark-all-read')
    markAllAsRead(@Body('userId') userId?: string) {
        return this.notificationsService.markAllAsRead(userId);
    }
}
