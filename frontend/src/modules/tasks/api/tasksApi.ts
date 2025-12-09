export interface Task {
    id: string;
    title: string;
    description: string;
    status: 'OPEN' | 'IN_PROGRESS' | 'DONE';
}

export interface CreateTaskDto {
    title: string;
    description: string;
    status?: 'OPEN' | 'IN_PROGRESS' | 'DONE';
}

export interface UpdateTaskDto {
    title?: string;
    description?: string;
    status?: 'OPEN' | 'IN_PROGRESS' | 'DONE';
}

const API_URL = 'http://localhost:3000/api/tasks';

export const tasksApi = {
    findAll: async (): Promise<Task[]> => {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Failed to fetch tasks');
        return response.json();
    },

    findOne: async (id: string): Promise<Task> => {
        const response = await fetch(`${API_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch task');
        return response.json();
    },

    create: async (data: CreateTaskDto): Promise<Task> => {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create task');
        return response.json();
    },

    update: async (id: string, data: UpdateTaskDto): Promise<Task> => {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update task');
        return response.json();
    },

    delete: async (id: string): Promise<void> => {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete task');
    },
};
