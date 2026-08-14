import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { KanbanService } from './kanban.service';
import { CreateCardTypeDto } from './dto/create-card-type.dto';
import { UpdateCardTypeDto } from './dto/update-card-type.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';
import { CardType } from './entities/card-type.entity';

@ApiTags('Kanban Card Types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller({ path: 'kanban/card-types', version: '1' })
export class CardTypeController {
    constructor(private readonly kanbanService: KanbanService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new card type' })
    @Permissions('manageCardTypes')
    create(@Body() dto: CreateCardTypeDto) {
        return this.kanbanService.createCardType(dto);
    }

    @Get('/squad/:squadId')
    @ApiOperation({ summary: 'Get all card types for a squad' })
    @Permissions('viewCardTypes')
    findAllBySquad(@Param('squadId') squadId: string) {
        return this.kanbanService.findAllCardTypesBySquad(squadId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a card type by id' })
    @Permissions('viewCardTypes')
    findOne(@Param('id') id: string) {
        return this.kanbanService.findCardTypeById(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update a card type' })
    @Permissions('manageCardTypes')
    update(@Param('id') id: string, @Body() dto: UpdateCardTypeDto) {
        return this.kanbanService.updateCardType(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a card type' })
    @Permissions('manageCardTypes')
    remove(@Param('id') id: string) {
        return this.kanbanService.deleteCardType(id);
    }
}
