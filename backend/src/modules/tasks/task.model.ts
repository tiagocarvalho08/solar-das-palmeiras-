export interface Task {
    id: string;
    title: string;
    description: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'DONE';
}

export class CreateTaskDto {
    title: string;
    description: string;
}

export class UpdateTaskDto {
    title?: string;
    description?: string;
    status?: 'OPEN' | 'IN_PROGRESS' | 'DONE';
}
