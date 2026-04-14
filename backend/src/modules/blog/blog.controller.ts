import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Req, Query, Header } from '@nestjs/common';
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

    @Public()
    @Get('share/:slug')
    @Header('Content-Type', 'text/html')
    @ApiOperation({ summary: 'Proxy to generate rich social media previews for SPAs' })
    async getShareMetadata(@Param('slug') slug: string, @Req() req: any) {
        let post;
        try {
            post = await this.blogService.findBySlugPublic(slug);
        } catch (e) {
            // Se o post não for localizado, retornamos metadados genéricos do blog
        }
        
        const protocol = req.headers['x-forwarded-proto'] || 'https';
        const host = req.headers['x-forwarded-host'] || req.headers['host'];
        
        // Determinar a URL do frontend baseada no host do backend
        let frontendUrl = `${protocol}://${host.replace('api.', '')}`;
        if (host.includes('localhost')) {
            frontendUrl = 'https://admin.eixo.localhost'; // Fallback para desenvolvimento local
        }

        // Sanitização básica para evitar quebra de HTML nas tags meta
        const escapeHtml = (unsafe: string) => {
            return (unsafe || '')
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        };

        const blogName = 'Eixo Tecnologia';
        const rawTitle = post ? `${post.title} | Blog` : `Blog | ${blogName}`;
        
        // Limpar o resumo de quebras de linha e limitar para garantir que o LinkedIn não o ignore
        const rawDescription = (post?.summary || 'Insights e histórias sobre o futuro digital.')
            .replace(/[\r\n]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 200); // Encurtar um pouco para aumentar chance de exibição
            
        const title = escapeHtml(rawTitle);
        const description = escapeHtml(rawDescription);
        const authorName = post?.author?.fullName || 'Redação Eixo';
        const publishDate = post?.publishedAt ? new Date(post.publishedAt).toISOString() : new Date().toISOString();
        
        // Garantir que a imagem seja um URL absoluto
        let image = `${frontendUrl}/logo.png`;
        if (post?.coverImage) {
            image = post.coverImage.startsWith('http') 
                ? post.coverImage 
                : `${frontendUrl}${post.coverImage.startsWith('/') ? '' : '/'}${post.coverImage}`;
        }
        
        const postUrl = `${frontendUrl}/blog/${slug}`;

        return `
            <!DOCTYPE html>
            <html lang="pt-br" prefix="og: http://ogp.me/ns# article: http://ogp.me/ns/article#">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                
                <title>${title}</title>
                <meta name="description" content="${description}">
                
                <!-- Open Graph / Facebook / LinkedIn -->
                <meta property="og:type" content="article">
                <meta property="og:site_name" content="${blogName}">
                <meta property="og:url" content="${postUrl}">
                <meta property="og:title" content="${title}">
                <meta property="og:description" content="${description}">
                <meta property="og:image" content="${image}">
                <meta property="og:image:secure_url" content="${image}">
                <meta property="og:image:width" content="1200">
                <meta property="og:image:height" content="630">
                <meta property="og:locale" content="pt_BR">
                
                <!-- Article Metadata -->
                <meta property="article:published_time" content="${publishDate}">
                <meta property="article:author" content="${authorName}">
                <meta property="article:section" content="Tecnologia">
                
                <!-- Twitter / X -->
                <meta name="twitter:card" content="summary_large_image">
                <meta name="twitter:site" content="@eixotech">
                <meta name="twitter:title" content="${title}">
                <meta name="twitter:description" content="${description}">
                <meta name="twitter:image" content="${image}">
                <meta name="twitter:url" content="${postUrl}">

                <!-- Schema.org / Google -->
                <meta itemprop="name" content="${title}">
                <meta itemprop="description" content="${description}">
                <meta itemprop="image" content="${image}">
                <link rel="image_src" href="${image}">

                <!-- Redirecionamento Híbrido -->
                <meta http-equiv="refresh" content="0; url=${postUrl}">
                <script>
                    window.location.href = "${postUrl}";
                </script>
            </head>
            <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f9fafb;">
                <div style="text-align: center; padding: 20px;">
                    <h1 style="color: #111827; font-size: 1.5rem;">${title}</h1>
                    <p style="color: #4b5563;">Redirecionando para o blog...</p>
                    <p style="font-size: 0.875rem; color: #9ca3af;">Se não for redirecionado em instantes <a href="${postUrl}" style="color: #2563eb;">clique aqui</a>.</p>
                </div>
            </body>
            </html>
        `;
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
