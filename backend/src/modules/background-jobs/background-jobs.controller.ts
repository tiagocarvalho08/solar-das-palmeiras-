import { Controller, Get, Post, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { BackgroundJobsService } from './background-jobs.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BackgroundJob } from './background-job.entity';

@Controller({ path: 'background-jobs', version: '1' })
export class BackgroundJobsController {
    constructor(
        private readonly backgroundJobsService: BackgroundJobsService,
        @InjectRepository(BackgroundJob)
        private readonly jobsRepository: Repository<BackgroundJob>,
    ) { }

    @Get()
    async findAll(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
    ) {
        const pageNum = parseInt(page, 10);
        const limitNum = parseInt(limit, 10);
        const skip = (pageNum - 1) * limitNum;

        const [data, total] = await this.jobsRepository.findAndCount({
            order: { created_at: 'DESC' },
            skip,
            take: limitNum,
        });

        return {
            data,
            meta: {
                total,
                page: pageNum,
                limit: limitNum,
                lastPage: Math.ceil(total / limitNum),
            },
        };
    }

    @Post(':id/retry')
    async retryJob(@Param('id', ParseUUIDPipe) id: string) {
        const job = await this.backgroundJobsService.retryJob(id);
        return job;
    }
}
