import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { CreateTaskDto, UpdateTaskDto } from './task.model';
import { Task } from './task.model';
import { randomUUID } from 'crypto';

@Injectable()
export class TasksService implements OnModuleInit {
    private tasks: Task[] = [];

    constructor(
        private readonly configService: ConfigurationService,
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'tasks',
            labelI18nKey: 'tasks:moduleName',
            items: [
                {
                    key: 'enableNotifications',
                    type: 'boolean',
                    labelI18nKey: 'tasks:enableNotifications', // keys from frontend i18n
                    defaultValue: 'true',
                },
                {
                    key: 'defaultPriority',
                    type: 'select',
                    labelI18nKey: 'tasks:defaultPriority',
                    defaultValue: 'MEDIUM',
                    options: ['LOW', 'MEDIUM', 'HIGH'],
                },
                {
                    key: 'autoArchiveValues',
                    type: 'number',
                    labelI18nKey: 'tasks:autoArchiveValues',
                    defaultValue: '30',
                }
            ]
        });
    }

    findAll(): Task[] {
        return this.tasks;
    }

    findOne(id: string): Task {
        const task = this.tasks.find(task => task.id === id);
        if (!task) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }
        return task;
    }

    create(createTaskDto: CreateTaskDto): Task {
        const task: Task = {
            id: randomUUID(),
            ...createTaskDto,
            status: 'OPEN',
        };
        this.tasks.push(task);
        return task;
    }

    update(id: string, updateTaskDto: UpdateTaskDto): Task {
        const task = this.findOne(id);
        const updatedTask = { ...task, ...updateTaskDto };
        this.tasks = this.tasks.map(t => (t.id === id ? updatedTask : t));
        return updatedTask;
    }

    delete(id: string): void {
        const task = this.findOne(id);
        this.tasks = this.tasks.filter(t => t.id !== task.id);
    }
}
