export interface OrganizationalUnit {
    id: string;
    code: string;
    name: string;
    acronym: string;
    description?: string;
    startDate: string;
    endDate?: string;
    // addressId: string; // Removed in favor of addresses relation
    costCenterId: string;
    parentId?: string;
    createdAt: string;
    updatedAt: string;
    // Relations (for display)
    addresses?: any[]; // Array of addresses
    costCenter?: { id: string; name: string; code: string };
    parent?: { id: string; name: string; code: string };
    children?: OrganizationalUnit[];
    managerId?: string;
    manager?: {
        id: string;
        fullName: string;
        email?: string;
    };
}

export interface CreateOrganizationalUnitDto {
    code: string;
    name: string;
    acronym: string;
    description?: string;
    startDate: string;
    endDate?: string;
    addressIds: string[]; // Changed from addressId string
    costCenterId: string;
    parentId?: string;
}

export interface UpdateOrganizationalUnitDto extends Partial<CreateOrganizationalUnitDto> { }

export interface OrganizationalUnitListResponse {
    items: OrganizationalUnit[];
    meta: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
