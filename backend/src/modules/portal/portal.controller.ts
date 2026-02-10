import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PortalService } from './portal.service';
import { CreatePortalPageDto, UpdatePortalPageDto } from './dto/portal.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Portal')
@ApiBearerAuth()
@UseGuards(AuthGuard, PermissionsGuard)
@Controller({ path: 'portal', version: '1' })
export class PortalController {
    constructor(private readonly portalService: PortalService) { }

    @Get('pages')
    @ApiOperation({ summary: 'List all portal pages' })
    @Permissions('PORTAL_PAGE_VIEW')
    async findAll(@Query() pagination: PaginationDto) {
        return this.portalService.findAll(pagination);
    }

    @Get('pages/:slug')
    @ApiOperation({ summary: 'Get page by slug with sessions and fields' })
    @Permissions('PORTAL_PAGE_VIEW')
    async findBySlug(@Param('slug') slug: string, @Req() req: any) {
        // Se o usuário tiver permissão de edição, ele pode ver rascunhos (Preview)
        const isAdmin = req.user?.permissions?.includes('PORTAL_PAGE_EDIT') || req.user?.username === 'admin';
        return this.portalService.findBySlug(slug, isAdmin);
    }

    @Get('pages/admin/:id')
    @ApiOperation({ summary: 'Get page by ID for admin editor' })
    @Permissions('PORTAL_PAGE_EDIT')
    async findOne(@Param('id') id: string) {
        // Precisamos retornar com sessões e campos também
        const page = await this.portalService.findOne(id);
        return this.portalService.findBySlug(page.slug, true);
    }

    @Post('pages')
    @ApiOperation({ summary: 'Create a new portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async create(@Body() dto: CreatePortalPageDto, @Req() req: any) {
        return this.portalService.create(dto, req.user);
    }

    @Put('pages/:id')
    @ApiOperation({ summary: 'Update portal page content and sessions' })
    @Permissions('PORTAL_PAGE_EDIT')
    async update(@Param('id') id: string, @Body() dto: UpdatePortalPageDto, @Req() req: any) {
        return this.portalService.update(id, dto, req.user);
    }

    @Delete('pages/:id')
    @ApiOperation({ summary: 'Remove a portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async remove(@Param('id') id: string, @Req() req: any) {
        return this.portalService.remove(id, req.user);
    }

    @Post('pages/:id/duplicate')
    @ApiOperation({ summary: 'Duplicate a portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async duplicate(@Param('id') id: string, @Body('slug') newSlug: string, @Req() req: any) {
        return this.portalService.duplicate(id, newSlug, req.user);
    }
}
