import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, HttpStatus, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FlvProductsService } from '../services/flv-products.service';
import { CreateProductDto, UpdateProductDto, CreateCategoryDto } from '../dto/product.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';
import { Public } from '../../auth/public.decorator';
import * as path from 'path';
import * as fs from 'fs';
import type { Response } from 'express';

@ApiTags('FLV - Produtos')
@Controller('flv/products')
export class FlvProductsController {
    private readonly uploadDir = path.join(process.cwd(), 'storage', 'uploads', 'flv');

    constructor(private readonly flvProductsService: FlvProductsService) {
        // Garantir que a pasta de uploads exista
        if (!fs.existsSync(this.uploadDir)) {
            fs.mkdirSync(this.uploadDir, { recursive: true });
        }
    }

    // --- CATEGORIES ---
    @Get('categories')
    @ApiOperation({ summary: 'Listar todas as categorias FLV' })
    async findAllCategories() {
        return this.flvProductsService.findAllCategories();
    }

    @Post('categories')
    @ApiOperation({ summary: 'Criar uma nova categoria FLV' })
    async createCategory(@Body() dto: CreateCategoryDto) {
        return this.flvProductsService.createCategory(dto);
    }

    @Delete('categories/:id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Excluir uma categoria FLV por ID' })
    async removeCategory(@Param('id') id: string) {
        return this.flvProductsService.removeCategory(id);
    }

    // --- PRODUCTS ---
    @Get()
    @ApiOperation({ summary: 'Listar todos os produtos FLV' })
    async findAll() {
        return this.flvProductsService.findAll();
    }

    @Get('template')
    @ApiOperation({ summary: 'Baixar template JSON modelo de produtos' })
    async getTemplate(@Res() res: Response) {
        const template = await this.flvProductsService.getTemplateJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="produtos_template.json"');
        return res.status(HttpStatus.OK).json(template);
    }

    @Get('export')
    @ApiOperation({ summary: 'Exportar todos os produtos em formato JSON' })
    async export(@Res() res: Response) {
        const data = await this.flvProductsService.exportJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="produtos_export.json"');
        return res.status(HttpStatus.OK).json(data);
    }

    @Post('import')
    @ApiOperation({ summary: 'Importar produtos a partir de um array JSON' })
    async import(@Body() data: any[]) {
        return this.flvProductsService.importJson(data);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de um produto FLV por ID' })
    async findOne(@Param('id') id: string) {
        return this.flvProductsService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar um novo produto FLV' })
    async create(@Body() dto: CreateProductDto) {
        return this.flvProductsService.create(dto);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar um produto FLV existente' })
    async update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
        return this.flvProductsService.update(id, dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Excluir um produto FLV por ID' })
    async remove(@Param('id') id: string) {
        return this.flvProductsService.remove(id);
    }

    // --- PHOTO UPLOAD & SERVE ---
    @Post('upload')
    @ApiOperation({ summary: 'Fazer upload de imagem do produto FLV' })
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(FileInterceptor('file'))
    async uploadPhoto(@UploadedFile() file: any) {
        const ext = path.extname(file.originalname);
        const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        const filePath = path.join(this.uploadDir, filename);

        fs.writeFileSync(filePath, file.buffer);

        return {
            url: `/api/v1/flv/products/photo/${filename}`
        };
    }

    @Public()
    @Get('photo/:filename')
    @ApiOperation({ summary: 'Servir imagem do produto de forma pública' })
    async servePhoto(@Param('filename') filename: string, @Res() res: Response) {
        const filePath = path.join(this.uploadDir, filename);
        if (!fs.existsSync(filePath)) {
            return res.status(HttpStatus.NOT_FOUND).send('Imagem não encontrada');
        }

        const ext = path.extname(filename).toLowerCase();
        let mimeType = 'image/jpeg';
        if (ext === '.png') mimeType = 'image/png';
        if (ext === '.gif') mimeType = 'image/gif';
        if (ext === '.webp') mimeType = 'image/webp';

        res.setHeader('Content-Type', mimeType);
        return res.sendFile(filePath);
    }
}
