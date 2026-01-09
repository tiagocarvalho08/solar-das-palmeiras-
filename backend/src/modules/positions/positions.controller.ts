import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { PositionsService } from './positions.service';
import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Cargos')
@Controller('positions')
export class PositionsController {
    constructor(private readonly positionsService: PositionsService) { }

    @Post()
    @ApiOperation({ summary: 'Criar cargo', description: 'Cadastra um novo cargo com seus detalhes e itens.' })
    @ApiBody({ type: CreatePositionDto })
    @ApiResponse({ status: 201, description: 'Cargo criado com sucesso.' })
    create(@Body() createPositionDto: CreatePositionDto) {
        return this.positionsService.create(createPositionDto);
    }

    @Get()
    @ApiOperation({ summary: 'Listar cargos', description: 'Retorna a lista de cargos, com opção de filtro por status.' })
    @ApiQuery({ name: 'status', required: false, description: 'Filtrar por status (ACTIVE, etc)' })
    @ApiResponse({ status: 200, description: 'Lista de cargos.' })
    findAll(@Query('status') status?: string) {
        if (status === 'ACTIVE') {
            return this.positionsService.findActive();
        }
        return this.positionsService.findAll();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar cargo por ID', description: 'Retorna os detalhes de um cargo específico.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiResponse({ status: 200, description: 'Cargo encontrado.' })
    findOne(@Param('id') id: string) {
        return this.positionsService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar cargo', description: 'Atualiza os dados de um cargo existente.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiBody({ type: UpdatePositionDto })
    @ApiResponse({ status: 200, description: 'Atualizado com sucesso.' })
    update(@Param('id') id: string, @Body() updatePositionDto: UpdatePositionDto) {
        return this.positionsService.update(id, updatePositionDto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remover cargo', description: 'Remove um cargo do sistema.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiResponse({ status: 200, description: 'Removido com sucesso.' })
    remove(@Param('id') id: string) {
        return this.positionsService.remove(id);
    }
}
