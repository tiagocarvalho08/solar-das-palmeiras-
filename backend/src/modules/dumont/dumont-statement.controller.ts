import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DumontStatementService, CreateStatementDto, UpdateStatementDto } from './dumont-statement.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UsersService } from '../users/users.service';

@ApiTags('Dumont Statement')
@Controller('dumont/statement')
export class DumontStatementController {
    constructor(
        private readonly statementService: DumontStatementService,
        private readonly usersService: UsersService,
    ) {}

    @Get('account/:accountId')
    @ApiOperation({ summary: 'Lista lançamentos de extrato de uma conta' })
    async findByAccount(
        @Param('accountId') accountId: string,
        @Query('userOuId') userOuId: string,
        @Query() paginationDto: PaginationDto,
        @Req() req?: any
    ) {
        let actualOuId = userOuId;
        if (userOuId === 'current' && req?.user?.id) {
            const user = await this.usersService.findOne(req.user.id);
            actualOuId = user.organizationalUnitId || '';
        }
        return this.statementService.findByAccount(accountId, actualOuId, paginationDto);
    }

    @Get('account/:accountId/credits')
    @ApiOperation({ summary: 'Retorna o total de créditos consumidos de uma conta' })
    async getTotalCredits(@Param('accountId') accountId: string) {
        const total = await this.statementService.getTotalCredits(accountId);
        return { total };
    }

    @Get('account/:accountId/stats')
    @ApiOperation({ summary: 'Retorna estatísticas detalhadas de consumo e limite semanal da conta' })
    async getWeeklyStats(@Param('accountId') accountId: string) {
        return this.statementService.getWeeklyStats(accountId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Retorna um lançamento pelo ID' })
    async findOne(@Param('id') id: string) {
        return this.statementService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Cria um novo lançamento de extrato' })
    async create(
        @Body() body: CreateStatementDto & { user: { id: string; name?: string; email?: string } },
        @Req() req?: any
    ) {
        const { user, ...dto } = body;
        const actualUser = { ...user };
        if (actualUser.id === 'current' && req?.user?.id) {
            actualUser.id = req.user.id;
        }
        return this.statementService.create(dto, actualUser);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualiza um lançamento existente' })
    async update(
        @Param('id') id: string,
        @Body() body: UpdateStatementDto & { user: { id: string; name?: string; email?: string } },
        @Req() req?: any
    ) {
        const { user, ...dto } = body;
        const actualUser = { ...user };
        if (actualUser.id === 'current' && req?.user?.id) {
            actualUser.id = req.user.id;
        }
        return this.statementService.update(id, dto, actualUser);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remove um lançamento de extrato' })
    async remove(
        @Param('id') id: string,
        @Body() body: { user: { id: string; name?: string; email?: string } },
        @Req() req?: any
    ) {
        const { user } = body;
        const actualUser = { ...user };
        if (actualUser.id === 'current' && req?.user?.id) {
            actualUser.id = req.user.id;
        }
        return this.statementService.remove(id, actualUser);
    }
}
