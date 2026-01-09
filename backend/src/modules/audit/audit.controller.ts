import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEntry } from './audit-entry.entity';
import { AuditEntryField } from './audit-entry-field.entity';

@ApiTags('Auditoria')
@Controller('audit')
export class AuditController {
    constructor(
        @InjectRepository(AuditEntry)
        private auditEntryRepository: Repository<AuditEntry>,
        @InjectRepository(AuditEntryField)
        private auditEntryFieldRepository: Repository<AuditEntryField>,
    ) { }

    @Get()
    @ApiOperation({ summary: 'Listar logs de auditoria', description: 'Retorna o histórico completo de operações realizadas na plataforma, permitindo filtros por operação, tabela e usuário.' })
    @ApiQuery({ name: 'operation', required: false, description: 'Filtrar por nome da operação (ex: CREATE_USER, DELETE_POSITION)' })
    @ApiQuery({ name: 'table_name', required: false, description: 'Filtrar por nome da tabela afetada' })
    @ApiQuery({ name: 'user_id', required: false, description: 'Filtrar por ID do usuário que realizou a ação' })
    @ApiQuery({ name: 'entry_type', required: false, description: 'Tipo da entrada (DATA_CHANGE ou EVENT)', example: 'DATA_CHANGE' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página', example: 1 })
    @ApiQuery({ name: 'limit', required: false, description: 'Quantidade de registros por página', example: 20 })
    @ApiResponse({ status: 200, description: 'Lista de logs recuperada com sucesso.' })
    async findAll(@Query() query: any) {
        const qb = this.auditEntryRepository.createQueryBuilder('audit');

        if (query.operation) {
            qb.andWhere('audit.operation = :operation', { operation: query.operation });
        }
        if (query.table_name) {
            qb.andWhere('audit.table_name = :table', { table: query.table_name });
        }
        if (query.user_id) {
            qb.andWhere('audit.user_id = :user', { user: query.user_id });
        }
        if (query.entry_type) {
            qb.andWhere('audit.entry_type = :type', { type: query.entry_type });
        }

        qb.orderBy('audit.timestamp_utc', 'DESC');

        // Simple pagination
        const page = query.page ? parseInt(query.page) : 1;
        const limit = query.limit ? parseInt(query.limit) : 20;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();

        return {
            data: items,
            meta: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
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
