import { Controller, Get, Post, Body, Put, Param, Delete, Query, Request, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PermissionGroupsService } from './permission-groups.service';
import { CreatePermissionGroupDto, UpdatePermissionGroupDto, AddPermissionsToGroupDto } from './dto/permission-group.dto';
import { UpdatePermissionGroupHomeDto } from './dto/permission-group-home.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Permissões - Grupos')
@Controller('permissions/groups')
export class PermissionGroupsController {
    constructor(private readonly groupsService: PermissionGroupsService) { }

    @Post()
    @RequirePermissions({ 'POST': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Criar grupo de permissões' })
    create(@Body() dto: CreatePermissionGroupDto, @Request() req: any) {
        return this.groupsService.create(dto, req.user.id, req.user.fullName);
    }

    @Get()
    @RequirePermissions({ 'GET': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Listar grupos de permissões' })
    findAll(@Query() paginationDto: PaginationDto) {
        return this.groupsService.findAll(paginationDto);
    }


    @Get('home-configs')
    @RequirePermissions({ 'GET': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Listar configurações de Home por Grupo' })
    getHomeConfigs() {
        return this.groupsService.getGroupHomeConfigs();
    }

    @Patch('home-configs')
    @RequirePermissions({ 'PATCH': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Atualizar configurações de Home por Grupo' })
    updateHomeConfigs(@Body() dto: UpdatePermissionGroupHomeDto, @Request() req: any) {
        return this.groupsService.updateGroupHomeConfigs(dto, req.user.id, req.user.fullName);
    }

    @Get(':id')
    @RequirePermissions({ 'GET': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Obter detalhes do grupo' })
    findOne(@Param('id') id: string) {
        return this.groupsService.findOne(id);
    }

    @Put(':id')
    @RequirePermissions({ 'PUT': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Atualizar grupo' })
    update(@Param('id') id: string, @Body() dto: UpdatePermissionGroupDto, @Request() req: any) {
        return this.groupsService.update(id, dto, req.user.id, req.user.fullName);
    }

    @Delete(':id')
    @RequirePermissions({ 'DELETE': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Remover grupo' })
    remove(@Param('id') id: string, @Request() req: any) {
        return this.groupsService.remove(id, req.user.id, req.user.fullName);
    }

    @Post(':id/permissions')
    @RequirePermissions({ 'POST': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Adicionar permissões ao grupo' })
    addPermissions(@Param('id') id: string, @Body() dto: AddPermissionsToGroupDto, @Request() req: any) {
        return this.groupsService.addPermissions(id, dto, req.user.id, req.user.fullName);
    }

    @Delete(':id/permissions/:permissionId')
    @RequirePermissions({ 'DELETE': 'EDIT_GROUP_PERMISSION' })
    @ApiOperation({ summary: 'Remover permissão do grupo' })
    removePermission(@Param('id') id: string, @Param('permissionId') permissionId: string, @Request() req: any) {
        return this.groupsService.removePermission(id, permissionId, req.user.id, req.user.fullName);
    }

    @Post('user/:userId')
    @RequirePermissions({ 'POST': 'EDIT_GROUP_USERS' })
    @ApiOperation({ summary: 'Vincular grupos ao usuário' })
    assignToUser(@Param('userId') targetUserId: string, @Body('groupIds') groupIds: string[], @Request() req: any) {
        return this.groupsService.assignGroupsToUser(targetUserId, groupIds, req.user.id, req.user.fullName);
    }

    @Get('user/:userId')
    @RequirePermissions({ 'GET': 'EDIT_GROUP_USERS' })
    @ApiOperation({ summary: 'Listar grupos do usuário' })
    findByUser(@Param('userId') targetUserId: string) {
        return this.groupsService.findGroupsByUser(targetUserId);
    }

}
