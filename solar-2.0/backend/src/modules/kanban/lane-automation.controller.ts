import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AutomationService } from './automation.service';
import { CreateLaneAutomationDto, UpdateLaneAutomationDto } from './dto';
import { LaneAutomation } from './entities/lane-automation.entity';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Kanban Automations')
@ApiBearerAuth()
@UseGuards(AuthGuard, PermissionsGuard)
@Controller('kanban')
export class LaneAutomationController {
    constructor(private readonly automationService: AutomationService) { }

    @Post('lanes/:laneId/automations')
    @Permissions('kanban_manage_lanes')
    @ApiOperation({ summary: 'Create lane automation' })
    create(@Param('laneId') laneId: string, @Body() dto: CreateLaneAutomationDto): Promise<LaneAutomation> {
        dto.laneId = laneId;
        return this.automationService.create(dto);
    }

    @Get('lanes/:laneId/automations')
    @Permissions('kanban_view')
    @ApiOperation({ summary: 'List automations for a lane' })
    findAll(@Param('laneId') laneId: string): Promise<LaneAutomation[]> {
        return this.automationService.findAllByLane(laneId);
    }

    @Patch('automations/:id')
    @Permissions('kanban_manage_lanes')
    @ApiOperation({ summary: 'Update automation' })
    update(@Param('id') id: string, @Body() dto: UpdateLaneAutomationDto): Promise<LaneAutomation> {
        return this.automationService.update(id, dto);
    }

    @Delete('automations/:id')
    @Permissions('kanban_manage_lanes')
    @ApiOperation({ summary: 'Delete automation' })
    remove(@Param('id') id: string): Promise<void> {
        return this.automationService.delete(id);
    }
}
