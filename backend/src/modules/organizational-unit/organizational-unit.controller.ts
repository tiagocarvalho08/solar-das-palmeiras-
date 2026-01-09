import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { OrganizationalUnitService } from './organizational-unit.service';
import { OrganizationalUnit } from './organizational-unit.entity';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Unidades Organizacionais')
@Controller('v1/organizational-units')
export class OrganizationalUnitController {
    constructor(private readonly ouService: OrganizationalUnitService) { }

    @Get()
    @ApiOperation({ summary: 'Listar UOs', description: 'Retorna uma lista paginada de unidades organizacionais, com filtros de busca e data de validade.' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página' })
    @ApiQuery({ name: 'limit', required: false, description: 'Itens por página' })
    @ApiQuery({ name: 'search', required: false, description: 'Busca por nome' })
    @ApiQuery({ name: 'parentId', required: false, description: 'Filtrar por ID da unidade pai' })
    @ApiQuery({ name: 'validAt', required: false, description: 'Data de referência para validade (ISO String)' })
    @ApiResponse({ status: 200, description: 'Lista recuperada.' })
    findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('parentId') parentId: string,
        @Query('validAt') validAt: string,
    ) {
        return this.ouService.findAll(page, limit, search, parentId, validAt);
    }

    @Get('tree')
    @ApiOperation({ summary: 'Obter árvore hierárquica', description: 'Retorna a estrutura completa de unidades em formato de árvore.' })
    @ApiResponse({ status: 200, description: 'Árvore retornada com sucesso.' })
    getTree() {
        return this.ouService.getTree();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar UO por ID', description: 'Retorna os detalhes de uma unidade organizacional.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiResponse({ status: 200, description: 'Unidade encontrada.' })
    findOne(@Param('id') id: string) {
        return this.ouService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar UO', description: 'Cadastra uma nova unidade organizacional.' })
    @ApiBody({ type: OrganizationalUnit })
    @ApiResponse({ status: 201, description: 'Unidade criada.' })
    create(@Body() body: Partial<OrganizationalUnit>) {
        return this.ouService.create(body);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar UO', description: 'Atualiza dados de uma unidade organizacional.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiBody({ type: OrganizationalUnit })
    @ApiResponse({ status: 200, description: 'Atualizada com sucesso.' })
    update(@Param('id') id: string, @Body() body: Partial<OrganizationalUnit>) {
        return this.ouService.update(id, body);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remover UO', description: 'Remove uma unidade organizacional (soft delete se aplicável).' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiResponse({ status: 200, description: 'Removida com sucesso.' })
    remove(@Param('id') id: string) {
        return this.ouService.remove(id);
    }

    // --- Hierarchy ---

    @Put(':id/manager')
    @ApiOperation({ summary: 'Definir Gestor', description: 'Atribui um usuário como gestor da unidade.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiBody({ schema: { type: 'object', properties: { managerId: { type: 'string' } } } })
    @ApiResponse({ status: 200, description: 'Gestor atribuído.' })
    async setManager(@Param('id') id: string, @Body() body: { managerId: string }) {
        return this.ouService.setManager(id, body.managerId);
    }

    @Get(':id/users')
    @ApiOperation({ summary: 'Listar usuários da UO', description: 'Retorna todos os usuários vinculados à unidade.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiResponse({ status: 200, description: 'Lista de usuários.' })
    async getUsers(@Param('id') id: string) {
        return this.ouService.getUsers(id);
    }

    @Post(':id/users')
    @ApiOperation({ summary: 'Adicionar usuários', description: 'Vincula usuários à unidade organizacional.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiBody({ schema: { type: 'object', properties: { userIds: { type: 'array', items: { type: 'string' } } } } })
    @ApiResponse({ status: 201, description: 'Usuários adicionados.' })
    async addUsers(@Param('id') id: string, @Body() body: { userIds: string[] }) {
        return this.ouService.addUsers(id, body.userIds);
    }

    @Delete(':id/users')
    @ApiOperation({ summary: 'Remover usuários', description: 'Desvincula usuários da unidade organizacional.' })
    @ApiParam({ name: 'id', description: 'ID da unidade' })
    @ApiBody({ schema: { type: 'object', properties: { userIds: { type: 'array', items: { type: 'string' } } } } })
    @ApiResponse({ status: 200, description: 'Usuários removidos.' })
    async removeUsers(@Param('id') id: string, @Body() body: { userIds: string[] }) {
        return this.ouService.removeUsers(id, body.userIds);
    }
}
