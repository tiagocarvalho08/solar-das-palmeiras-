import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BackgroundJob, JobStatus } from './background-job.entity';
import { IJobHandler } from './dto/job-handler.interface';

@Injectable()
export class BackgroundJobsService implements OnApplicationBootstrap {
    private readonly logger = new Logger(BackgroundJobsService.name);
    private handlers = new Map<string, IJobHandler>();
    private isProcessing = false;

    constructor(
        @InjectRepository(BackgroundJob)
        private jobsRepository: Repository<BackgroundJob>,
    ) { }

    onApplicationBootstrap() {
        this.logger.log(`Background Jobs Service initialized. Ready to process jobs.`);
    }

    /**
     * Registra um Handler para um tipo de Job
     */
    registerHandler(type: string, handler: IJobHandler) {
        if (this.handlers.has(type)) {
            this.logger.warn(`Handler for type ${type} is being overwritten!`);
        }
        this.handlers.set(type, handler);
        this.logger.log(`Registered handler for job type: ${type}`);
    }

    /**
     * Adiciona um job na fila persistente
     */
    async enqueue<T = any>(type: string, payload: T): Promise<BackgroundJob> {
        const job = this.jobsRepository.create({
            type,
            payload,
            status: JobStatus.PENDING,
        });
        return this.jobsRepository.save(job);
    }

    /**
     * Loop do Agendador que busca jobs pendentes e processa.
     */
    @Cron(CronExpression.EVERY_10_SECONDS)
    async processQueue() {
        // Evita concorrência na mesma instância
        if (this.isProcessing) return;
        this.isProcessing = true;

        try {
            // Pega 1 job pendente por vez (FIFO baseado pela data criacao)
            // Fazemos o update lock via QueryBuilder para evitar race conditions 
            // se houver múltiplas instâncias (embora na nossa arquitetura seja apenas 1 container por tenant)
            const job = await this.jobsRepository
                .createQueryBuilder('job')
                .setLock('pessimistic_write')
                .useTransaction(true)
                .where('job.status = :status', { status: JobStatus.PENDING })
                .orderBy('job.created_at', 'ASC')
                .getOne();

            if (!job) {
                return; // Nem avisa nada, loop vazio
            }

            this.logger.debug(`Processing job ${job.id} of type ${job.type}`);

            // Update para PROCESSING
            job.status = JobStatus.PROCESSING;
            job.attempts += 1;
            await this.jobsRepository.save(job);

            const handler = this.handlers.get(job.type);

            if (!handler) {
                throw new Error(`No handler registered for job type: ${job.type}`);
            }

            // Despacha e aguarda finalizar (isso roda síncrono no loop do worker, mas assíncrono para a API que solicitou)
            await handler.handle(job.payload);

            // Concluiu com sucesso
            job.status = JobStatus.COMPLETED;
            job.error = null;
            await this.jobsRepository.save(job);

            this.logger.debug(`Job ${job.id} completed successfully`);

        } catch (error) {
            this.logger.error(`Error processing job: ${error instanceof Error ? error.message : error}`);

            // Se quebrou de forma sistêmica, precisamos atualizar o job (se capturado)
            // No ideal faríamos um catch no job.id, então vamos tentar capturar os últimos em PROCESSING e setar PRA FAIL
            await this.markProcessingAsFailed(error instanceof Error ? error.message : 'Unknown error');
        } finally {
            this.isProcessing = false;
        }
    }

    private async markProcessingAsFailed(errorMessage: string) {
        const processingJobs = await this.jobsRepository.find({
            where: { status: JobStatus.PROCESSING },
        });

        for (const job of processingJobs) {
            job.status = JobStatus.FAILED;
            job.error = errorMessage;
            await this.jobsRepository.save(job);
            this.logger.error(`Job ${job.id} marked as FAILED. Error: ${errorMessage}`);
        }
    }

    /**
     * Endpoint Action para Retry de Job manual
     */
    async retryJob(id: string): Promise<BackgroundJob> {
        const job = await this.jobsRepository.findOne({ where: { id } });

        if (!job) {
            throw new Error('Job not found');
        }

        if (job.status !== JobStatus.FAILED) {
            throw new Error('Only FAILED jobs can be retried');
        }

        job.status = JobStatus.PENDING;
        job.error = null;
        return this.jobsRepository.save(job);
    }
}
