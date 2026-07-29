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

/** Limite máximo por arquivo: 10 MB */
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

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
        summary: 'Extrai exames bioquímicos estruturados a partir de imagens ou PDFs de laudos', 
        description: 'Aceita upload multipart/form-data (campo "files") com imagens ou PDFs, ou JSON contendo arrays de imagens e/ou PDFs em Base64.' 
    })
    @ApiConsumes('multipart/form-data', 'application/json')
    @ApiResponse({ status: 201, description: 'Exames extraídos com sucesso.' })
    @ApiResponse({ status: 400, description: 'Nenhum arquivo ou payload base64 fornecido, formato inválido ou arquivo excede o limite de tamanho.' })
    @ApiResponse({ status: 422, description: 'Documento corrompido, borrado ou ilegível pela IA.' })
    @ApiResponse({ status: 502, description: 'Falha na integração com a API da OpenAI.' })
    async extract(
        @UploadedFiles() files: any[], // Tipado como any[] para evitar dependências ausentes de Multer no escopo global
        @Body() body: ExtractExamesDto,
        @Req() req: any
    ): Promise<ExtractionResponse> {
        const base64Images: string[] = [];
        const pdfInputs: { base64: string; filename: string }[] = [];
        const currentUser = req.user || { id: 'system', name: 'System' };

        const allowedImageMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        const allowedPdfMimes = ['application/pdf'];
        const allAllowedMimes = [...allowedImageMimes, ...allowedPdfMimes];

        // 1. Processar opção Multipart (Opção 1)
        if (files && files.length > 0) {
            for (const file of files) {
                // Validar tipo de arquivo
                if (!allAllowedMimes.includes(file.mimetype)) {
                    throw new BadRequestException(
                        `Formato de arquivo não suportado: ${file.mimetype}. Use imagens (JPEG, PNG, WEBP) ou PDF.`
                    );
                }

                // Validar tamanho do arquivo
                if (file.size && file.size > MAX_FILE_SIZE_BYTES) {
                    throw new BadRequestException(
                        `O arquivo "${file.originalname || 'sem nome'}" excede o limite de 10 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
                    );
                }

                if (allowedPdfMimes.includes(file.mimetype)) {
                    // PDF: enviar como input_file para a OpenAI
                    const pdfBase64 = file.buffer.toString('base64');
                    pdfInputs.push({
                        base64: pdfBase64,
                        filename: file.originalname || `laudo_${Date.now()}.pdf`,
                    });
                } else {
                    // Imagem: converter buffer para string base64
                    const base64 = file.buffer.toString('base64');
                    base64Images.push(`data:${file.mimetype};base64,${base64}`);
                }
            }
        } 
        // 2. Processar opção JSON Base64 (Opção 2)
        else {
            // 2a. Imagens via JSON
            if (body && body.images && body.images.length > 0) {
                for (const img of body.images) {
                    if (typeof img !== 'string' || img.trim() === '') {
                        throw new BadRequestException('A imagem Base64 deve ser uma string não vazia.');
                    }
                    base64Images.push(img);
                }
            }

            // 2b. PDFs via JSON
            if (body && body.pdfs && body.pdfs.length > 0) {
                for (let idx = 0; idx < body.pdfs.length; idx++) {
                    const pdf = body.pdfs[idx];
                    if (typeof pdf !== 'string' || pdf.trim() === '') {
                        throw new BadRequestException('O PDF Base64 deve ser uma string não vazia.');
                    }
                    // Extrair o base64 puro (remover data URI header se presente)
                    let pdfBase64 = pdf;
                    if (pdf.startsWith('data:application/pdf;base64,')) {
                        pdfBase64 = pdf.replace('data:application/pdf;base64,', '');
                    }
                    pdfInputs.push({
                        base64: pdfBase64,
                        filename: `laudo_json_${idx}.pdf`,
                    });
                }
            }
        }

        // 3. Validar se algum documento foi fornecido
        if (base64Images.length === 0 && pdfInputs.length === 0) {
            throw new BadRequestException(
                'Nenhum documento de laudo foi enviado. Use multipart/form-data com o campo "files" (imagens ou PDFs) ou JSON com "images" e/ou "pdfs" em Base64.'
            );
        }

        // 4. Executar extração via serviço
        return this.nutepService.extractExamesFromDocuments(base64Images, pdfInputs, currentUser);
    }
}

