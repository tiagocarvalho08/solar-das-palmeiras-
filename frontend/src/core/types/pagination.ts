export interface PaginationParams {
    page?: number;
    limit?: number;
    search?: string;
    filters?: any;
    sort?: string;
    order?: 'ASC' | 'DESC';
    [key: string]: any;
}
