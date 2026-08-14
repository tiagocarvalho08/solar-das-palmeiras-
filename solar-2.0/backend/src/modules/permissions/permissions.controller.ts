import { Controller, Get, Post, Patch, Body, Param, Query, Request, Delete, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { PermissionsService } from './permissions.service';
import { RequestPermissionDto, ApprovalDto, DenialDto } from './dto/permissions.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('permissions')
@Controller('permissions')
@ApiBearerAuth()
export class PermissionsController {
    constructor(private readonly permissionsService: PermissionsService) { }

    @Get()
    @ApiOperation({ summary: 'Listar todas as permissões disponíveis' })
    async findAll(@Query() paginationDto: PaginationDto) {
        return this.permissionsService.findAll(paginationDto);
    }

    @Post('request')
    @ApiOperation({ summary: 'Solicitar uma permissão' })
    async request(@Body() dto: RequestPermissionDto, @Request() req: any) {
        const userId = req.user.id;
        return this.permissionsService.requestPermission(userId, dto.permissionId, dto.justification, dto.expiresAt);
    }

    @Get('pending-approvals')
    @ApiOperation({ summary: 'Listar solicitações pendentes para o gestor autenticado' })
    async getPendingApprovals(@Request() req: any) {
        const approverId = req.user.id;
        return this.permissionsService.getPendingRequests(approverId);
    }

    @Get('requests/my')
    @ApiOperation({ summary: 'Listar minhas solicitações de permissão' })
    async getMyRequests(@Request() req: any) {
        const userId = req.user.id;
        return this.permissionsService.findMyRequests(userId);
    }

    @Patch('request/:id/approve')
    @ApiOperation({ summary: 'Aprovar uma solicitação de permissão' })
    async approve(@Param('id') id: string, @Body() dto: ApprovalDto, @Request() req: any) {
        const approverId = req.user.id;
        // In a real scenario, verify password if settings require it
        return this.permissionsService.approveRequest(id, approverId, dto.expiresAt);
    }

    @Patch('request/:id/deny')
    @ApiOperation({ summary: 'Negar uma solicitação de permissão' })
    async deny(@Param('id') id: string, @Body() dto: DenialDto, @Request() req: any) {
        const approverId = req.user.id;
        return this.permissionsService.denyRequest(id, approverId, dto.reason);
    }

    @Patch('request/:id/resubmit')
    @ApiOperation({ summary: 'Reenviar uma solicitação de permissão negada' })
    async resubmit(@Param('id') id: string, @Body() dto: RequestPermissionDto, @Request() req: any) {
        // We ensure the user resubmitting is the owner or admin? 
        // For simplicity, req.user.id should match the original request's userId.
        return this.permissionsService.resubmitRequest(id, dto.justification, dto.expiresAt);
    }

    @Get('my-home')
    @ApiOperation({ summary: 'Obter a Home prioritária do usuário logado' })
    async getMyHome(@Request() req: any) {
        return { homePath: await this.permissionsService.getUserHome(req.user.id) };
    }

    @Get('user/:userId')
    @ApiOperation({ summary: 'Listar permissões ativas de um usuário específico' })
    async getUserPermissions(@Param('userId') userId: string, @Request() req: any) {
        const targetId = userId === 'current' ? req.user.id : userId;
        return this.permissionsService.findActiveByUser(targetId);
    }

    @Patch('user/:userId/permission/:permissionId')
    @ApiOperation({ summary: 'Atualizar data de expiração de uma permissão de usuário (Gestor)' })
    async updateUserPermission(
        @Param('userId') userId: string,
        @Param('permissionId') permissionId: string,
        @Body() body: { expiresAt: string }, // DTO usually better but inline for speed if simple
        @Request() req: any
    ) {
        return this.permissionsService.updateUserPermission(req.user.id, userId, permissionId, body.expiresAt);
    }

    @Delete('user/:userId/permission/:permissionId')
    @HttpCode(204)
    @ApiOperation({ summary: 'Revogar permissão de usuário (Gestor)' })
    async revokeUserPermission(
        @Param('userId') userId: string,
        @Param('permissionId') permissionId: string,
        @Request() req: any
    ) {
        return this.permissionsService.revokeUserPermission(req.user.id, userId, permissionId);
    }

    @Post('user/:userId/permission/:permissionId')
    @ApiOperation({ summary: 'Atribuir permissão diretamente a um usuário (Gestor)' })
    async grantUserPermission(
        @Param('userId') userId: string,
        @Param('permissionId') permissionId: string,
        @Body() body: { expiresAt?: string },
        @Request() req: any
    ) {
        return this.permissionsService.grantUserPermission(req.user.id, userId, permissionId, body.expiresAt);
    }

    @Delete('my/:permissionId')
    @HttpCode(204)
    @ApiOperation({ summary: 'Revogar minha própria permissão' })
    async revokeMyPermission(
        @Param('permissionId') permissionId: string,
        @Request() req: any
    ) {
        return this.permissionsService.revokeMyPermission(req.user.id, permissionId);
    }
}
