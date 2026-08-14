import { Controller, Get, Post, Put, Body, Param, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { DumontAccountService } from './dumont-account.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { UsersService } from '../users/users.service';

@ApiTags('Dumont Accounts')
@Controller('dumont/accounts')
export class DumontAccountController {
    constructor(
        private readonly accountService: DumontAccountService,
        private readonly usersService: UsersService,
    ) {}

    @Get()
    @ApiOperation({ summary: 'Lista todas as contas (administração)' })
    async findAll(@Query() paginationDto: PaginationDto) {
        return this.accountService.findAll(paginationDto);
    }

    @Get('accessible')
    @ApiOperation({ summary: 'Lista contas acessíveis pelo usuário autenticado' })
    async findAccessible(@Query('userOuId') userOuId: string, @Req() req: any) {
        let actualOuId = userOuId;
        if (userOuId === 'current' && req?.user?.id) {
            const user = await this.usersService.findOne(req.user.id);
            actualOuId = user.organizationalUnitId || '';
        }
        return this.accountService.findAccessibleAccounts(actualOuId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Retorna uma conta pelo ID' })
    async findOne(@Param('id') id: string) {
        return this.accountService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Cria uma nova conta corporativa' })
    async create(
        @Body() body: { 
            name: string; 
            organizational_unit_id: string; 
            start_date?: Date | string; 
            weekly_credits_limit?: number; 
            end_date?: Date | string | null; 
        }
    ) {
        return this.accountService.create(body);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualiza uma conta existente' })
    async update(
        @Param('id') id: string,
        @Body() body: Partial<{ 
            name: string; 
            organizational_unit_id: string; 
            start_date: Date | string; 
            weekly_credits_limit: number; 
            end_date: Date | string | null; 
        }>,
    ) {
        return this.accountService.update(id, body);
    }
}
