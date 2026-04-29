/** Última modificação: 2026-04-22 14:43 */
import { Controller, Get, Post, Body, Patch, Param, Delete, Put, Query, Res, HttpCode, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiHeader, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import type { Response } from 'express';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UserStatus } from './user.entity';

@ApiTags('Usuários')
@Controller('users')
@RequirePermissions({
    'GET': 'users_view',
    'POST': 'users_create',
    'PUT': 'users_edit',
    'PATCH': 'users_edit',
    'DELETE': 'users_delete'
})
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get('subordinates')
    @ApiOperation({ summary: 'Listar subordinados', description: 'Lista usuários que pertencem à unidade gerida pelo usuário atual ou suas descendentes.' })
    async getSubordinates(@Request() req: any, @Query() paginationDto: PaginationDto) {
        return this.usersService.findSubordinates(req.user.id, paginationDto);
    }

    @Post()
    @ApiOperation({ summary: 'Criar novo usuário', description: 'Registra um novo usuário completo na plataforma.' })
    @ApiResponse({ status: 201, description: 'Usuário criado com sucesso.' })
    @ApiHeader({ name: 'Location', description: 'URI do novo recurso' })
    async create(@Body() createUserDto: CreateUserDto, @Res({ passthrough: true }) res: Response) {
        const user = await this.usersService.create(createUserDto);
        res.header('Location', `/api/v1/users/${user.id}`);
        return user;
    }

    @Get()
    @ApiOperation({ summary: 'Listar usuários', description: 'Retorna uma lista paginada e filtrável.' })
    findAll(@Query() paginationDto: PaginationDto, @Query('employeeCode') employeeCode?: string, @Query('managerUserId') managerUserId?: string) {
        // Garantir que filtros passados diretamente na query sejam processados
        if (!paginationDto.filters) paginationDto.filters = {};
        if (employeeCode) paginationDto.filters.employeeCode = employeeCode;
        if (managerUserId) paginationDto.filters.managerUserId = managerUserId;
        
        return this.usersService.findAll(paginationDto);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter usuário por ID', description: 'Busca os detalhes completos de um usuário específico através do seu UUID.' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário', example: 'd290f1ee-6c54-4b01-90e6-d701748f0851' })
    @ApiResponse({ status: 200, description: 'Usuário encontrado.' })
    @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
    findOne(@Param('id') id: string) {
        return this.usersService.findOne(id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar usuário', description: 'Atualiza as informações de um usuário existente.' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário' })
    update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
        return this.usersService.update(id, updateUserDto);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Alterar status do usuário', description: 'Ativa ou desativa um usuário no sistema.' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário' })
    @ApiResponse({ status: 200, description: 'Status atualizado com sucesso.' })
    updateStatus(@Param('id') id: string, @Body('status') status: UserStatus) {
        return this.usersService.updateStatus(id, status);
    }

    @Patch(':id/password')
    @ApiOperation({ summary: 'Alterar senha', description: 'Permite que um administrador ou o próprio usuário altere sua senha de acesso.' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário' })
    changePassword(@Param('id') id: string, @Body() changePasswordDto: ChangePasswordDto) {
        return this.usersService.changePassword(id, changePasswordDto);
    }

    @Delete(':id')
    @HttpCode(204)
    @ApiOperation({ summary: 'Remover usuário', description: 'Remove permanentemente um usuário (hard delete).' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário' })
    @ApiResponse({ status: 204, description: 'Usuário removido com sucesso.' })
    remove(@Param('id') id: string) {
        return this.usersService.remove(id);
    }

}
