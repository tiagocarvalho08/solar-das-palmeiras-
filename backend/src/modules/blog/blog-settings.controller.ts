import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BlogSettingsService } from './blog-settings.service';
import { Public } from '../auth/public.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Blog Settings')
@ApiBearerAuth()
@Controller({ path: 'blog/settings', version: '1' })
export class BlogSettingsController {
    constructor(private readonly settingsService: BlogSettingsService) {}

    @Public()
    @Get()
    @ApiOperation({ summary: 'Busca as configurações visuais do blog' })
    async getSettings() {
        return this.settingsService.getSettings();
    }

    @Put()
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Atualiza as configurações do blog' })
    async updateSettings(@Body() dto: any) {
        return this.settingsService.updateSettings(dto);
    }
}
