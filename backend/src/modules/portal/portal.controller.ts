import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, Req, Res } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PortalService } from './portal.service';
import { PortalAiService } from './portal-ai.service';
import { Public } from '../auth/public.decorator';
import { CreatePortalPageDto, UpdatePortalPageDto } from './dto/portal.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Portal')
@ApiBearerAuth()
@Controller({ path: 'portal', version: '1' })
export class PortalController {
    constructor(
        private readonly portalService: PortalService,
        private readonly aiService: PortalAiService
    ) { }

    @Get('pages')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'List all portal pages' })
    @Permissions('PORTAL_PAGE_VIEW')
    async findAll(@Query() pagination: PaginationDto) {
        return this.portalService.findAll(pagination);
    }

    @Public()
    @Get('pages/:slug')
    @ApiOperation({ summary: 'Get page by slug with sessions and fields' })
    async findBySlug(@Param('slug') slug: string, @Req() req: any) {
        // Se o usuário tiver permissão de edição, ele pode ver rascunhos (Preview)
        const isAdmin = req.user?.permissions?.includes('PORTAL_PAGE_EDIT') || req.user?.username === 'admin';
        const isAuthenticated = !!req.user;
        return this.portalService.findBySlug(slug, isAdmin, isAuthenticated);
    }

    @Get('pages/admin/:id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Get page by ID for admin editor' })
    @Permissions('PORTAL_PAGE_EDIT')
    async findOne(@Param('id') id: string) {
        // Precisamos retornar com sessões e campos também
        const page = await this.portalService.findOne(id);
        return this.portalService.findBySlug(page.slug, true);
    }

    @Post('pages')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Create a new portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async create(@Body() dto: CreatePortalPageDto, @Req() req: any) {
        return this.portalService.create(dto, req.user);
    }

    @Put('pages/:id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Update portal page content and sessions' })
    @Permissions('PORTAL_PAGE_EDIT')
    async update(@Param('id') id: string, @Body() dto: UpdatePortalPageDto, @Req() req: any) {
        return this.portalService.update(id, dto, req.user);
    }

    @Delete('pages/:id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Remove a portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async remove(@Param('id') id: string, @Req() req: any) {
        return this.portalService.remove(id, req.user);
    }

    @Post('pages/:id/duplicate')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Duplicate a portal page' })
    @Permissions('PORTAL_PAGE_EDIT')
    async duplicate(@Param('id') id: string, @Body('slug') newSlug: string, @Req() req: any) {
        return this.portalService.duplicate(id, newSlug, req.user);
    }

    @Get('pages/:id/json')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Get page structure as JSON' })
    @Permissions('PORTAL_PAGE_EDIT')
    async getJson(@Param('id') id: string) {
        return this.portalService.getJson(id);
    }

    @Put('pages/:id/json')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Update page from JSON structure' })
    @Permissions('PORTAL_PAGE_EDIT')
    async updateJson(@Param('id') id: string, @Body() dto: UpdatePortalPageDto, @Req() req: any) {
        // Reuse update logic as it handles replacement of sessions
        return this.portalService.update(id, dto, req.user);
    }

    @Get('pages/:id/history')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Get page history' })
    @Permissions('PORTAL_PAGE_VIEW')
    async getHistory(@Param('id') id: string) {
        return this.portalService.getHistory(id);
    }

    @Get('history/:id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Get history version detail' })
    @Permissions('PORTAL_PAGE_VIEW')
    async getHistoryVersion(@Param('id') id: string) {
        return this.portalService.getHistoryVersion(id);
    }

    @Post('history/:id/restore')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Restore a history version' })
    @Permissions('PORTAL_PAGE_EDIT')
    async restoreVersion(@Param('id') id: string, @Req() req: any) {
        return this.portalService.restoreVersion(id, req.user);
    }

    @Post('pages/:id/ai-update')
    @UseGuards(AuthGuard, PermissionsGuard)
    @ApiOperation({ summary: 'Generate page update with AI' })
    @Permissions('PORTAL_PAGE_EDIT')
    async generateAiUpdate(@Param('id') id: string, @Body() body: { instruction: string; currentSessions: any[] }) {
        return this.aiService.generatePageUpdate(body.currentSessions, body.instruction);
    }

    @Public()
    @Get('serve-static/:slug')
    @ApiOperation({ summary: 'Serve portal page as static raw HTML' })
    async serveStatic(@Param('slug') slug: string, @Res() res: any) {
        const html = await this.portalService.getOrGenerateStaticHtml(slug);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
    }
}
