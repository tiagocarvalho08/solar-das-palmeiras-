import { 
    Controller, 
    Post, 
    UseInterceptors, 
    UploadedFiles, 
    Body, 
    Req, 
    BadRequestException, 
    HttpCode, 
    HttpStatus 
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { NutepService, ExtractionResponse } from './nutep.service';
import { ExtractExamesDto } from './dto/extract-exames.dto';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';

@ApiTags('Nutep')
@ApiBearerAuth()
@Controller('nutep')
export class NutepController {
    constructor(private readonly nutepService: NutepService) {}

    @Post('exames/extract')
    @HttpCode(HttpStatus.CREATED)
    @RequirePermissions({ POST: 'extractNutepExams' })
    @UseInterceptors(FilesInterceptor('files'))
    @ApiOperation({ 
        summary: 'Extrai exames bioquímicos estruturados a partir de imagens de laudos', 
        description: 'Aceita upload multipart/form-data (campo "files") com imagens ou JSON contendo o array de imagens em Base64.' 
    })
    @ApiConsumes('multipart/form-data', 'application/json')
    @ApiResponse({ status: 201, description: 'Exames extraídos com sucesso.' })
    @ApiResponse({ status: 400, description: 'Nenhum arquivo ou payload base64 fornecido ou formato inválido.' })
    @ApiResponse({ status: 422, description: 'Imagem corrompida, borrada ou ilegível pela IA.' })
    @ApiResponse({ status: 502, description: 'Falha na integração com a API da OpenAI.' })
    async extract(
        @UploadedFiles() files: any[], // Tipado como any[] para evitar dependências ausentes de Multer no escopo global
        @Body() body: ExtractExamesDto,
        @Req() req: any
    ): Promise<ExtractionResponse> {
        const base64Images: string[] = [];
        const currentUser = req.user || { id: 'system', name: 'System' };

        // 1. Processar opção Multipart (Opção 1)
        if (files && files.length > 0) {
            for (const file of files) {
                // Validar tipos de arquivos aceitos (imagens)
                const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
                if (!allowedMimeTypes.includes(file.mimetype)) {
                    throw new BadRequestException(`Formato de arquivo não suportado: ${file.mimetype}. Use apenas imagens (JPEG, PNG, WEBP).`);
                }

                // Converter buffer para string base64
                const base64 = file.buffer.toString('base64');
                base64Images.push(`data:${file.mimetype};base64,${base64}`);
            }
        } 
        // 2. Processar opção JSON Base64 (Opção 2)
        else if (body && body.images && body.images.length > 0) {
            for (const img of body.images) {
                if (typeof img !== 'string' || img.trim() === '') {
                    throw new BadRequestException('A imagem Base64 deve ser uma string não vazia.');
                }
                base64Images.push(img);
            }
        }

        // 3. Validar se alguma imagem foi fornecida
        if (base64Images.length === 0) {
            throw new BadRequestException('Nenhuma imagem do laudo foi enviada (use multipart/form-data com o campo "files" ou JSON com "images" em Base64).');
        }

        // 4. Executar extração via serviço
        return this.nutepService.extractExamesFromImages(base64Images, currentUser);
    }
}
