export interface CostCenter {
    id: string;
    code: string;
    name: string;
    description?: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateCostCenterDto {
    code: string;
    name: string;
    description?: string;
}

export interface UpdateCostCenterDto extends Partial<CreateCostCenterDto> {
    isActive?: boolean;
}

export interface CostCenterListResponse {
    items: CostCenter[];
    meta: {
        total: number;
        page: number;
        limit: number;
        pages: number;
    };
}
