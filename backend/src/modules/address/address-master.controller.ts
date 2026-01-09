import { Controller, Get, Post, Query, UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AddressMasterService } from './address-master.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';

@ApiTags('Mestre de Endereços')
@Controller('address-master')
export class AddressMasterController {
    constructor(private readonly addressMasterService: AddressMasterService) { }

    @Get()
    @ApiOperation({ summary: 'Pesquisar endereços mestre', description: 'Busca endereços na base mestre (CEP, Logradouro) com paginação.' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página' })
    @ApiQuery({ name: 'limit', required: false, description: 'Itens por página' })
    @ApiQuery({ name: 'search', required: false, description: 'Termo de busca (logradouro, bairro, etc)' })
    @ApiQuery({ name: 'cep', required: false, description: 'Filtrar por CEP exato' })
    @ApiQuery({ name: 'active', required: false, description: 'Status ativo' })
    @ApiResponse({ status: 200, description: 'Lista retornada com sucesso.' })
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('cep') cep: string,
        @Query('active') active: string,
    ) {
        return this.addressMasterService.findAll(page, limit, search, cep, active);
    }

    @Get('by-cep')
    @ApiOperation({ summary: 'Consultar CEP', description: 'Busca um endereço específico pelo CEP.' })
    @ApiQuery({ name: 'cep', required: true, description: 'CEP para consulta (apenas números ou com hífen)' })
    @ApiResponse({ status: 200, description: 'Endereço encontrado.' })
    @ApiResponse({ status: 400, description: 'CEP obrigatório.' })
    @ApiResponse({ status: 404, description: 'CEP não encontrado.' })
    async findByCep(@Query('cep') cep: string) {
        if (!cep) throw new BadRequestException('CEP is required');
        return this.addressMasterService.findByCep(cep);
    }

    @Post('import/csv')
    @ApiOperation({ summary: 'Importar CSV', description: 'Importa endereços em massa via arquivo CSV.' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                    description: 'Arquivo CSV contendo os endereços (Colunas: cep, logradouro, bairro, cidade, uf)'
                },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Importação processada.' })
    @UseInterceptors(FileInterceptor('file'))
    async importCsv(@UploadedFile() file: any) { // Using 'any' to avoid strict type checks without @types/multer
        if (!file) {
            throw new BadRequestException('File is required');
        }
        return this.addressMasterService.importCsv(file.buffer);
    }
}
