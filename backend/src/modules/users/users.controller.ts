import { Controller, Get, Post, Body, Patch, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UserStatus } from './user.entity';

@ApiTags('Usuários')
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Post()
    @ApiOperation({ summary: 'Criar novo usuário', description: 'Registra um novo usuário completo na plataforma, incluindo dados pessoais, organizacionais e sociais.' })
    @ApiResponse({ status: 201, description: 'Usuário criado com sucesso.' })
    @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
    create(@Body() createUserDto: CreateUserDto) {
        return this.usersService.create(createUserDto);
    }

    @Get()
    @ApiOperation({ summary: 'Listar usuários', description: 'Retorna uma lista paginada e filtrável de todos os usuários cadastrados.' })
    @ApiQuery({ name: 'query', required: false, description: 'Termo de busca para filtrar por nome ou email' })
    findAll(@Query() query: any) {
        return this.usersService.findAll(query);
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
    @ApiOperation({ summary: 'Remover usuário', description: 'Remove permanentemente um usuário do sistema (hard delete).' })
    @ApiParam({ name: 'id', description: 'UUID único do usuário' })
    @ApiResponse({ status: 200, description: 'Usuário removido com sucesso.' })
    remove(@Param('id') id: string) {
        return this.usersService.remove(id);
    }
}
