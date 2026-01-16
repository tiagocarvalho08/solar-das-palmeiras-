import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEntry } from './audit-entry.entity';
import { AuditService } from './audit.service';
import { AuditEntryField } from './audit-entry-field.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Auditoria')
@Controller('audit')
export class AuditController {
    constructor(
        @InjectRepository(AuditEntry)
        private auditEntryRepository: Repository<AuditEntry>,
        @InjectRepository(AuditEntryField)
        private auditEntryFieldRepository: Repository<AuditEntryField>,
        private readonly auditService: AuditService,
    ) { }

    @Get()
    @ApiOperation({ summary: 'Listar logs de auditoria', description: 'Retorna o histórico completo de operações.' })
    @ApiResponse({ status: 200, description: 'Lista de logs recuperada com sucesso.' })
    async findAll(@Query() paginationDto: PaginationDto) {
        console.log('AuditController: filters received?', paginationDto.filters ? JSON.stringify(paginationDto.filters) : 'undefined');
        return this.auditService.findAll(paginationDto);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhe do log', description: 'Retorna os detalhes de uma entrada de auditoria específica, incluindo campos alterados se for uma mudança de dados.' })
    @ApiParam({ name: 'id', description: 'ID único da entrada de auditoria' })
    @ApiResponse({ status: 200, description: 'Detalhes do log encontrados.' })
    @ApiResponse({ status: 404, description: 'Log não encontrado.' })
    async findOne(@Param('id') id: string) {
        const entry = await this.auditEntryRepository.findOne({ where: { id } });
        if (!entry) return null;

        if (entry.entry_type === 'DATA_CHANGE') {
            const fields = await this.auditEntryFieldRepository.find({
                where: { audit_entry_id: id },
            });
            return { ...entry, fields };
        }

        return entry;
    }
}
