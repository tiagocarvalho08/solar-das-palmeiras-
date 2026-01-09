export interface TableMetadata {
    tableName: string;
    columnCount: string; // Counts from SQL often come as strings
    rowCount: string;
    size: string;
    lastAccess: string;
}

export interface TableRecord {
    [key: string]: any;
}

export interface TableRecordsResponse {
    data: TableRecord[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
    columns: { column_name: string; data_type: string }[];
}


const API_URL = '/api/v1';

export const dbEditorApi = {
    getTables: async (): Promise<TableMetadata[]> => {
        const response = await fetch(`${API_URL}/db-editor/tables`);
        if (!response.ok) throw new Error('Failed to fetch tables');
        return response.json();
    },

    getRecords: async (tableName: string, page: number = 1): Promise<TableRecordsResponse> => {
        const response = await fetch(`${API_URL}/db-editor/tables/${tableName}/records?page=${page}`);
        if (!response.ok) throw new Error('Failed to fetch records');
        return response.json();
    },

    updateRecord: async (tableName: string, id: string, data: any): Promise<any> => {
        const response = await fetch(`${API_URL}/db-editor/tables/${tableName}/records/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update record');
        return response.json();
    }
};
