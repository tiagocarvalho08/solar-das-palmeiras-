import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateDumontSteps1713123800000 implements MigrationInterface {
    name = 'UpdateDumontSteps1713123800000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Primeiro limpamos os steps antigos para garantir a ordem e IDs novos
        // Nota: Em produção seríamos mais cuidadosos, mas aqui os steps são definições estáticas
        await queryRunner.query(`DELETE FROM "dumont_step"`);

        const steps = [
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a10",
                "title": "Aguardando Demanda",
                "executor_class": "GenericStep",
                "start_message": "Olá! Descreva sua demanda e eu vou orquestrar o atendimento completo.",
                "end_message": "Entendido. Vou começar a processar sua solicitação.",
                "predecessor_id": null,
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
                "title": "Entendendo demanda",
                "executor_class": "GenericStep",
                "start_message": "Estou analisando sua solicitação para entender todos os requisitos...",
                "end_message": "Análise concluída com sucesso.",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a10",
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13",
                "title": "Criando protótipos",
                "executor_class": "GenericStep",
                "start_message": "Iniciando a criação dos protótipos de alta fidelidade...",
                "end_message": "Protótipos concluídos e prontos para visualização.",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12",
                "title": "Criando plano de atendimento",
                "executor_class": "GenericStep",
                "start_message": "Desenvolvendo o plano de execução detalhado...",
                "end_message": "Plano de atendimento gerado e anexado.",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13",
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14",
                "title": "Criando script de testes",
                "executor_class": "GenericStep",
                "start_message": "Elaborando os principais casos de teste para validação...",
                "end_message": "Scripts de teste finalizados.",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12",
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15",
                "title": "Realizando implementação da solução",
                "executor_class": "GenericStep",
                "start_message": "Construindo a solução",
                "end_message": "Liberando para homologação",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14",
                "is_generic": true
            },
            {
                "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a17",
                "title": "Aguardando homologação",
                "executor_class": "GenericStep",
                "start_message": "Preparando homologação",
                "end_message": "Homologação finalizada",
                "predecessor_id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15",
                "is_generic": true
            }
        ];

        for (const step of steps) {
            await queryRunner.query(`
                INSERT INTO "dumont_step" 
                (id, title, start_message, end_message, executor_class, predecessor_id, is_generic)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
            `, [step.id, step.title, step.start_message, step.end_message, step.executor_class, step.predecessor_id, step.is_generic]);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "dumont_step"`);
        // O down ideal voltaria para o estado anterior, mas como estamos evoluindo o seed, 
        // em um ambiente real usaríamos DOWN para reverter para a versão anterior específica.
    }
}
