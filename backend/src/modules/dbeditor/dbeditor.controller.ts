import { Controller, Get, Put, Param, Query, Body, Logger } from '@nestjs/common';
import { DbEditorService } from './dbeditor.service';

@Controller('db-editor')
export class DbEditorController {
    private readonly logger = new Logger(DbEditorController.name);

    constructor(private readonly dbEditorService: DbEditorService) { }

    @Get('tables')
    async getTables() {
        this.logger.log('Fetching database tables metadata');
        return this.dbEditorService.getTables();
    }

    @Get('tables/:tableName/records')
    async getTableRecords(
        @Param('tableName') tableName: string,
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 30,
    ) {
        this.logger.log(`Fetching records for table: ${tableName}`);
        return this.dbEditorService.getTableRecords(tableName, page, limit);
    }

    @Put('tables/:tableName/records/:id')
    async updateRecord(
        @Param('tableName') tableName: string,
        @Param('id') id: string,
        @Body() updateData: any,
    ) {
        this.logger.log(`Updating record ${id} in table ${tableName}`);
        return this.dbEditorService.updateRecord(tableName, id, updateData);
    }
}
