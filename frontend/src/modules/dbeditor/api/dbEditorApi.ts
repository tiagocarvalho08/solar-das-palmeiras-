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


import { apiClient } from '../../../core/api/apiClient';

export const dbEditorApi = {
    getTables: async (): Promise<TableMetadata[]> => {
        const response = await apiClient.get<TableMetadata[]>('/db-editor/tables');
        return response.data;
    },

    getRecords: async (tableName: string, page: number = 1): Promise<TableRecordsResponse> => {
        const response = await apiClient.get<TableRecordsResponse>(`/db-editor/tables/${tableName}/records`, {
            params: { page }
        });
        return response.data;
    },

    updateRecord: async (tableName: string, id: string, data: any): Promise<any> => {
        const response = await apiClient.put(`/db-editor/tables/${tableName}/records/${id}`, data);
        return response.data;
    }
};
