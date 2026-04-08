import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { BlogService } from './blog.service';
import { CreateBlogPostDto, UpdateBlogPostDto } from './dto/blog-post.dto';
import { Public } from '../auth/public.decorator';
import { JwtAuthGuard as AuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions as Permissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Blog')
@ApiBearerAuth()
@Controller({ path: 'blog', version: '1' })
export class BlogController {
    constructor(private readonly blogService: BlogService) {}

    // --- Public Endpoints ---

    @Public()
    @Get()
    @ApiOperation({ summary: 'List all active and published blog posts' })
    @ApiQuery({ name: 'search', required: false, type: String })
    @ApiQuery({ name: 'category', required: false, type: String })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    async findAllPublic(
        @Query('search') search?: string,
        @Query('category') category?: string,
        @Query('limit') limit?: number,
    ) {
        return this.blogService.findAllPublic({ search, category, limit });
    }

    @Public()
    @Get(':slug')
    @ApiOperation({ summary: 'Get a published blog post by slug' })
    async findBySlugPublic(@Param('slug') slug: string) {
        return this.blogService.findBySlugPublic(slug);
    }

    // --- Admin Endpoints ---

    @Get('admin/list')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_VIEW')
    @ApiOperation({ summary: 'List all blog posts for editor (admin)' })
    async findAllAdmin() {
        return this.blogService.findAllAdmin();
    }

    @Get('admin/deleted')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_VIEW')
    @ApiOperation({ summary: 'List all soft-deleted blog posts (recycle bin)' })
    async findDeleted() {
        return this.blogService.findAllDeleted();
    }

    @Get('admin/:id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_VIEW')
    @ApiOperation({ summary: 'Get blog post by ID (admin)' })
    async findOne(@Param('id') id: string) {
        return this.blogService.findOne(id);
    }

    @Post()
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Create a new blog post' })
    async create(@Body() dto: CreateBlogPostDto, @Req() req: any) {
        return this.blogService.create(dto, req.user);
    }

    @Put(':id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Update a blog post' })
    async update(@Param('id') id: string, @Body() dto: UpdateBlogPostDto) {
        return this.blogService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Soft delete a blog post' })
    async remove(@Param('id') id: string) {
        return this.blogService.softDelete(id);
    }

    @Post(':id/restore')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Restore a deleted blog post' })
    async restore(@Param('id') id: string) {
        return this.blogService.restore(id);
    }

    @Post(':id/featured')
    @UseGuards(AuthGuard, PermissionsGuard)
    @Permissions('BLOG_EDIT')
    @ApiOperation({ summary: 'Definir postagem como destaque' })
    async toggleFeatured(@Param('id') id: string) {
        return this.blogService.toggleFeatured(id);
    }
}
