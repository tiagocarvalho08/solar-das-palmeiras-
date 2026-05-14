import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class DatabaseRepairService implements OnModuleInit {
    private readonly logger = new Logger(DatabaseRepairService.name);

    constructor(private dataSource: DataSource) {}

    async onModuleInit() {
        this.logger.log('>>> Verificando integridade do módulo SalesPilot...');
        
        try {
            // 1. Garante a existência da tabela de controle de versões do sistema
            await this.dataSource.query(`
                CREATE TABLE IF NOT EXISTS sys_module_versions (
                    module_name VARCHAR(100) PRIMARY KEY,
                    version INTEGER NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
            `);

            // 2. Lê a versão atual do manifesto local
            const versionPath = path.join(__dirname, '..', 'modules.version.json');
            if (!fs.existsSync(versionPath)) {
                this.logger.warn('Manifesto modules.version.json não encontrado. Rodando reparos por segurança.');
                await this.runFullRepair();
                return;
            }

            const manifest = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
            const moduleName = manifest.name;
            const currentVersion = manifest.version;

            // 3. Verifica no banco qual a versão instalada
            const dbVersionRes = await this.dataSource.query(
                `SELECT version FROM sys_module_versions WHERE module_name = $1`,
                [moduleName]
            );

            const installedVersion = dbVersionRes.length > 0 ? dbVersionRes[0].version : -1;

            if (currentVersion > installedVersion) {
                this.logger.log(`Atualizando schema do módulo ${moduleName}: v${installedVersion} -> v${currentVersion}`);
                await this.runFullRepair();
                
                // 4. Atualiza a versão no banco
                await this.dataSource.query(`
                    INSERT INTO sys_module_versions (module_name, version, updated_at)
                    VALUES ($1, $2, CURRENT_TIMESTAMP)
                    ON CONFLICT (module_name) DO UPDATE SET 
                        version = EXCLUDED.version,
                        updated_at = CURRENT_TIMESTAMP;
                `, [moduleName, currentVersion]);
                
                this.logger.log(`Módulo ${moduleName} atualizado com sucesso para v${currentVersion}.`);
            } else {
                this.logger.log(`Módulo ${moduleName} já está na versão v${currentVersion}. Pulando reparos.`);
            }

        } catch (err) {
            this.logger.error('Falha crítica na verificação do módulo:', err);
        }
    }

    private async runFullRepair() {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();

        try {
            this.logger.log('Executando scripts de reparo de tabelas e colunas...');

            // Tabela: salespilot_lead_campaigns (Vínculos)
            await queryRunner.query(`
                CREATE TABLE IF NOT EXISTS salespilot_lead_campaigns (
                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                    "leadId" UUID NOT NULL,
                    "campaignId" UUID NOT NULL,
                    status VARCHAR DEFAULT 'ACTIVE',
                    "currentStepIndex" INTEGER DEFAULT 0,
                    "lastActionAt" TIMESTAMP,
                    "nextActionAt" TIMESTAMP,
                    "enrolledAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    metadata JSONB DEFAULT '{}'
                );
            `);

            // Garantir colunas de IA na tabela de leads (caso não existam)
            const leadColumns = await queryRunner.query(`
                SELECT column_name FROM information_schema.columns 
                WHERE table_name = 'salespilot_leads'
            `);
            const columnNames = leadColumns.map((c: any) => c.column_name);

            if (!columnNames.includes('closureProbability')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "closureProbability" INTEGER DEFAULT 0;`);
            }
            if (!columnNames.includes('isAiManaged')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "isAiManaged" BOOLEAN DEFAULT false;`);
            }
            if (!columnNames.includes('aiSummary')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "aiSummary" TEXT;`);
            }
            if (!columnNames.includes('behavioralAnalysis')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "behavioralAnalysis" TEXT;`);
            }
            if (!columnNames.includes('negotiation_value')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "negotiation_value" DECIMAL(12,2) DEFAULT 0;`);
            }
            if (!columnNames.includes('sale_date')) {
                await queryRunner.query(`ALTER TABLE salespilot_leads ADD COLUMN "sale_date" TIMESTAMP;`);
            }

        } finally {
            await queryRunner.release();
        }
    }
}
