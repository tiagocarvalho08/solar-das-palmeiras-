import { Controller, Get, Param, NotFoundException, Query } from '@nestjs/common';
import { ModulesService } from './modules.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Módulos')
@Controller('modules')
export class ModulesController {
    constructor(private readonly modulesService: ModulesService) { }

    @Get()
    @ApiOperation({ summary: 'Listar módulos', description: 'Retorna a lista de módulos registrados.' })
    @ApiResponse({ status: 200, description: 'Lista de módulos.' })
    findAll(@Query() paginationDto: PaginationDto) {
        return this.modulesService.findAll(paginationDto);
    }

    @Get('recent')
    @ApiOperation({ summary: 'Módulos recentes', description: 'Retorna módulos adicionados nos últimos 30 dias.' })
    findRecent() {
        return this.modulesService.findRecent();
    }

    @Get(':key')
    @ApiOperation({ summary: 'Obter módulo por chave', description: 'Retorna detalhes de um módulo.' })
    async findOne(@Param('key') key: string) {
        const module = await this.modulesService.findOneByKey(key);
        if (!module) {
            throw new NotFoundException(`Module with key ${key} not found`);
        }
        return module;
    }
}
