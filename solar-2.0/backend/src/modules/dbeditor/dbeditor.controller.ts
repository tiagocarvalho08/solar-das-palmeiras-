import { Controller, Get, Put, Param, Query, Body, Logger } from '@nestjs/common';
import { DbEditorService } from './dbeditor.service';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody } from '@nestjs/swagger';

@ApiTags('Editor de Dados')
@Controller({ path: 'db-editor', version: '1' })
export class DbEditorController {
    private readonly logger = new Logger(DbEditorController.name);

    constructor(private readonly dbEditorService: DbEditorService) { }

    @Get('tables')
    @ApiOperation({ summary: 'Listar tabelas', description: 'Retorna os metadados de todas as tabelas do banco de dados.' })
    @ApiResponse({ status: 200, description: 'Metadados das tabelas recuperados.' })
    async getTables() {
        this.logger.log('Fetching database tables metadata');
        return this.dbEditorService.getTables();
    }

    @Get('tables/:tableName/records')
    @ApiOperation({ summary: 'Listar registros', description: 'Retorna registros de uma tabela específica com paginação.' })
    @ApiParam({ name: 'tableName', description: 'Nome da tabela' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página (padrão: 1)' })
    @ApiQuery({ name: 'limit', required: false, description: 'Registros por página (padrão: 30)' })
    @ApiResponse({ status: 200, description: 'Registros recuperados com sucesso.' })
    async getTableRecords(
        @Param('tableName') tableName: string,
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 30,
    ) {
        this.logger.log(`Fetching records for table: ${tableName}`);
        return this.dbEditorService.getTableRecords(tableName, page, limit);
    }

    @Put('tables/:tableName/records/:id')
    @ApiOperation({ summary: 'Atualizar registro', description: 'Atualiza um registro específico em uma tabela dinâmica.' })
    @ApiParam({ name: 'tableName', description: 'Nome da tabela' })
    @ApiParam({ name: 'id', description: 'ID do registro (Primary Key)' })
    @ApiBody({
        schema: {
            type: 'object',
            description: 'Objeto JSON com chaves e valores a serem atualizados.',
            example: { "column_name": "new_value", "status": "ACTIVE" }
        }
    })
    @ApiResponse({ status: 200, description: 'Registro atualizado.' })
    async updateRecord(
        @Param('tableName') tableName: string,
        @Param('id') id: string,
        @Body() updateData: any,
    ) {
        this.logger.log(`Updating record ${id} in table ${tableName}`);
        return this.dbEditorService.updateRecord(tableName, id, updateData);
    }
}
