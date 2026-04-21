import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedDumontSteps1713123700000 implements MigrationInterface {
    name = 'SeedDumontSteps1713123700000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Step 1: Entendendo demanda
        await queryRunner.query(`
            INSERT INTO "dumont_step" 
            (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
            VALUES (
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
                'Entendendo demanda',
                'Com certeza! Estou analisando os detalhes da sua solicitação para mapear todos os requisitos técnicos e de negócio.',
                'Perfeito. Concluí o mapeamento inicial e já entendi o escopo principal.',
                'GenericStep',
                NULL,
                true
            )
            ON CONFLICT (id) DO NOTHING
        `);

        // Step 2: Criando plano de atendimento
        await queryRunner.query(`
            INSERT INTO "dumont_step" 
            (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
            VALUES (
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
                'Criando plano de atendimento',
                'Agora, estou estruturando o plano de execução passo a passo para garantir que nada seja esquecido.',
                'Plano de atendimento detalhado foi estruturado com sucesso.',
                'GenericStep',
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
                true
            )
            ON CONFLICT (id) DO NOTHING
        `);

        // Step 3: Criando protótipos
        await queryRunner.query(`
            INSERT INTO "dumont_step" 
            (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
            VALUES (
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
                'Criando protótipos',
                'Iniciando a fase criativa. Estou desenhando as interfaces e fluxos visuais baseados no plano.',
                'Protótipos finalizados. O visual está incrível!',
                'GenericStep',
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
                true
            )
            ON CONFLICT (id) DO NOTHING
        `);

        // Step 4: Criando script de testes
        await queryRunner.query(`
            INSERT INTO "dumont_step" 
            (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
            VALUES (
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
                'Criando script de testes',
                'Para garantir a qualidade, estou elaborando os roteiros de teste e validação rigorosos.',
                'Critérios de aceitação e scripts de teste prontos.',
                'GenericStep',
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
                true
            )
            ON CONFLICT (id) DO NOTHING
        `);

        // Step 5: Apresentando plano e protótipos para validação
        await queryRunner.query(`
            INSERT INTO "dumont_step" 
            (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
            VALUES (
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
                'Apresentando plano e protótipos para validação',
                'Consolidando o pacote de entrega para sua revisão final...',
                'Concluí minha parte! Por favor, revise os artefatos gerados. O que acha de seguirmos dessa forma?',
                'GenericStep',
                'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
                true
            )
            ON CONFLICT (id) DO NOTHING
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "dumont_step" WHERE id IN (
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15'
        )`);
    }
}
