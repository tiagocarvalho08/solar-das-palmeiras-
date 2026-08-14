import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { google } from "googleapis";

@Injectable()
export class GoogleDriveService {
    private readonly logger = new Logger(GoogleDriveService.name);

    /**
     * Instancia o cliente autenticado do Google Drive
     */
    private getDriveClient(credentialsJson: string) {
        try {
            const creds = JSON.parse(credentialsJson);
            const auth = new google.auth.JWT({
                email: creds.client_email,
                key: creds.private_key,
                scopes: ["https://www.googleapis.com/auth/drive"]
            });
            return google.drive({ version: "v3", auth });
        } catch (error) {
            this.logger.error("Erro ao autenticar no Google Drive:", error);
            throw new BadRequestException("Credenciais do Google Drive inválidas ou corrompidas.");
        }
    }

    /**
     * Lista arquivos de uma pasta
     */
    async listFiles(folderId: string | undefined, credentialsJson: string) {
        if (!credentialsJson) {
            throw new BadRequestException("Configuração de credenciais do Google Drive ausente.");
        }
        const drive = this.getDriveClient(credentialsJson);
        const query = folderId ? `'${folderId}' in parents and trashed = false` : "trashed = false";

        try {
            const response = await drive.files.list({
                q: query,
                fields: "files(id, name, mimeType, createdTime)",
                spaces: "drive",
                supportsAllDrives: true,
                includeItemsFromAllDrives: true
            });
            return response.data.files || [];
        } catch (error) {
            this.logger.error("Erro ao listar arquivos do Google Drive:", error);
            throw new BadRequestException(`Erro na API do Google Drive: ${error.message}`);
        }
    }

    /**
     * Lê/Baixa o conteúdo de um arquivo em texto
     */
    async readFile(fileId: string, credentialsJson: string): Promise<string> {
        if (!credentialsJson) {
            throw new BadRequestException("Configuração de credenciais do Google Drive ausente.");
        }
        const drive = this.getDriveClient(credentialsJson);

        try {
            // 1. Obter metadados do arquivo para verificar o mimeType e evitar lixo binário
            const metadataResponse = await drive.files.get({
                fileId: fileId,
                fields: "id, name, mimeType, size",
                supportsAllDrives: true
            });
            const file = metadataResponse.data;

            const isTextOrDoc = 
                file.mimeType?.startsWith("text/") || 
                file.mimeType === "application/json" || 
                file.mimeType === "application/javascript" || 
                file.mimeType === "application/x-javascript" ||
                file.mimeType === "application/xml" ||
                file.mimeType === "text/csv" ||
                file.mimeType === "application/vnd.google-apps.document" || // Documento nativo Google Doc
                file.mimeType === "application/vnd.google-apps.spreadsheet"; // Planilha nativa Google Sheets

            if (!isTextOrDoc) {
                return `[Aviso do MCP]: O arquivo '${file.name}' é um documento binário (${file.mimeType}) e não pode ser lido como texto plano. Metadados do arquivo: Nome: '${file.name}', Tamanho: ${file.size || "desconhecido"} bytes.`;
            }

            // 2. Baixar o arquivo (ou exportar se for documento nativo do Google)
            let content = "";
            if (file.mimeType === "application/vnd.google-apps.document") {
                const exportResponse = await drive.files.export({
                    fileId: fileId,
                    mimeType: "text/plain"
                }, { responseType: "text" });
                content = exportResponse.data as string;
            } else if (file.mimeType === "application/vnd.google-apps.spreadsheet") {
                const exportResponse = await drive.files.export({
                    fileId: fileId,
                    mimeType: "text/csv"
                }, { responseType: "text" });
                content = exportResponse.data as string;
            } else {
                const response = await drive.files.get({
                    fileId: fileId,
                    alt: "media",
                    supportsAllDrives: true
                }, { responseType: "text" });
                content = response.data as string;
            }

            // 3. Truncar se for muito longo para não estourar o limite de tokens da API do usuário (TPM)
            const maxChars = 15000;
            if (content && content.length > maxChars) {
                return content.substring(0, maxChars) + `\n\n... [AVISO DO MCP: O conteúdo do arquivo excedeu o limite máximo de leitura de ${maxChars} caracteres e foi truncado para segurança de tokens]`;
            }

            return content || "";
        } catch (error) {
            this.logger.error(`Erro ao ler arquivo ${fileId} do Google Drive:`, error);
            throw new BadRequestException(`Erro ao ler arquivo do Google Drive: ${error.message}`);
        }
    }

    /**
     * Extrai o texto plano de um PDF do Google Drive
     */
    async readPdf(fileId: string, credentialsJson: string): Promise<string> {
        if (!credentialsJson) {
            throw new BadRequestException("Configuração de credenciais do Google Drive ausente.");
        }
        const drive = this.getDriveClient(credentialsJson);

        try {
            const response = await drive.files.get({
                fileId: fileId,
                alt: "media",
                supportsAllDrives: true
            }, { responseType: "arraybuffer" });

            const buffer = Buffer.from(response.data as ArrayBuffer);
            return await new Promise((resolve, reject) => {
                // eslint-disable-next-line @typescript-eslint/no-var-requires
                const PDFParser = require("pdf2json");
                const pdfParser = new PDFParser(this, 1);
                
                pdfParser.on("pdfParser_dataError", (errData: any) => {
                    this.logger.error("Erro interno do parser PDF:", errData.parserError);
                    reject(new Error("Falha na leitura do PDF: " + errData.parserError));
                });
                
                pdfParser.on("pdfParser_dataReady", () => {
                    let content = pdfParser.getRawTextContent();
                    
                    const maxChars = 20000;
                    if (content && content.length > maxChars) {
                        content = content.substring(0, maxChars) + `\n\n... [AVISO DO MCP: O texto do PDF excedeu ${maxChars} caracteres e foi truncado]`;
                    }
                    resolve(content || "Nenhum texto encontrado no PDF.");
                });
                
                pdfParser.parseBuffer(buffer);
            });
        } catch (error) {
            this.logger.error(`Erro ao ler PDF ${fileId} do Google Drive:`, error);
            throw new BadRequestException(`Erro ao ler e processar PDF do Google Drive: ${error.message}`);
        }
    }

    /**
     * Escreve/Cria um arquivo no Google Drive
     */
    async writeFile(
        fileName: string,
        content: string,
        folderId: string | undefined,
        credentialsJson: string
    ): Promise<string> {
        if (!credentialsJson) {
            throw new BadRequestException("Configuração de credenciais do Google Drive ausente.");
        }
        const drive = this.getDriveClient(credentialsJson);

        try {
            const fileMetadata: any = {
                name: fileName,
            };
            if (folderId) {
                fileMetadata.parents = [folderId];
            }

            const media = {
                mimeType: "text/plain",
                body: content
            };

            const file = await drive.files.create({
                requestBody: fileMetadata,
                media: media,
                fields: "id",
                supportsAllDrives: true
            });

            this.logger.log(`Arquivo criado com sucesso no Google Drive: ${file.data.id}`);
            return file.data.id || "";
        } catch (error) {
            this.logger.error("Erro ao criar arquivo no Google Drive:", error);
            throw new BadRequestException(`Erro ao gravar arquivo no Google Drive: ${error.message}`);
        }
    }

    /**
     * Move um arquivo no Google Drive para outra pasta de destino.
     * Se targetFolderName for informado e a pasta não existir no diretório raiz, ela será criada.
     */
    async moveFile(
        fileId: string,
        targetFolderName: string | undefined,
        targetFolderId: string | undefined,
        rootFolderId: string | undefined,
        credentialsJson: string
    ): Promise<string> {
        if (!credentialsJson) {
            throw new BadRequestException("Configuração de credenciais do Google Drive ausente.");
        }
        const drive = this.getDriveClient(credentialsJson);

        try {
            let finalTargetFolderId = targetFolderId || "";

            // Buscar ou criar pasta por nome se ID direto não foi fornecido
            if (!finalTargetFolderId && targetFolderName) {
                if (!rootFolderId) {
                    throw new BadRequestException("Pasta compartilhada raiz não configurada para criar a pasta por nome.");
                }
                const folderQuery = `'${rootFolderId}' in parents and name = '${targetFolderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
                const folderResponse = await drive.files.list({
                    q: folderQuery,
                    fields: "files(id, name)",
                    spaces: "drive",
                    supportsAllDrives: true,
                    includeItemsFromAllDrives: true
                });
                
                const folders = folderResponse.data.files || [];
                if (folders.length > 0) {
                    finalTargetFolderId = folders[0].id || "";
                } else {
                    const folderMetadata = {
                        name: targetFolderName,
                        mimeType: "application/vnd.google-apps.folder",
                        parents: [rootFolderId]
                    };
                    const createdFolder = await drive.files.create({
                        requestBody: folderMetadata,
                        fields: "id",
                        supportsAllDrives: true
                    });
                    finalTargetFolderId = createdFolder.data.id || "";
                    this.logger.log(`Pasta de destino '${targetFolderName}' criada com ID: ${finalTargetFolderId}`);
                }
            }

            if (!finalTargetFolderId) {
                throw new BadRequestException("É necessário fornecer targetFolderName ou targetFolderId.");
            }

            // Obter os pais (parents) atuais do arquivo para removê-los
            const fileInfo = await drive.files.get({
                fileId: fileId,
                fields: "parents",
                supportsAllDrives: true
            });
            const previousParents = (fileInfo.data.parents || []).join(",");

            // Mover o arquivo atualizando os parents
            await drive.files.update({
                fileId: fileId,
                addParents: finalTargetFolderId,
                removeParents: previousParents,
                fields: "id, name, parents",
                supportsAllDrives: true
            });

            const folderLabel = targetFolderName ? `'${targetFolderName}'` : `ID: ${finalTargetFolderId}`;
            this.logger.log(`Arquivo ${fileId} movido para a pasta ${folderLabel}`);
            return `Arquivo movido com sucesso para a pasta ${folderLabel}.`;
        } catch (error) {
            this.logger.error(`Erro ao mover arquivo ${fileId} no Google Drive:`, error);
            throw new BadRequestException(`Erro ao mover arquivo no Google Drive: ${error.message}`);
        }
    }
}
