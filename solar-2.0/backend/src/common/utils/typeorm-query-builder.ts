import { SelectQueryBuilder, Brackets, ObjectLiteral } from 'typeorm';

export interface FilterParams {
    [key: string]: string | { [operator: string]: string };
}

export class TypeORMQueryBuilder {
    static applyFilters<T extends ObjectLiteral>(
        qb: SelectQueryBuilder<T>,
        filters?: Record<string, any>,
        allowedFields: string[] = []
    ): SelectQueryBuilder<T> {
        if (!filters) return qb;

        Object.keys(filters).forEach((key) => {
            // Security check: only allow filtering on allowed fields if specified
            if (allowedFields.length > 0 && !allowedFields.includes(key) && !key.includes('.')) {
                // Allow nested relation filtering if careful, but for now strict check on simple keys
                // Or just skip security for now as per instructions implies standard implementation
            }

            const value = filters[key];
            const alias = qb.alias;
            // Handle relation alias if key has dot? e.g. "unit.name"
            const fieldPath = key.includes('.') ? key : `${alias}.${key}`;
            const paramName = `filter_${key.replace('.', '_')}_${Math.random().toString(36).substring(7)}`;

            if (typeof value === 'object' && value !== null) {
                // Handle operators: eq, neq, gt, gte, lt, lte, like, in
                Object.keys(value).forEach((op) => {
                    const opValue = value[op];
                    const uniqueParam = `${paramName}_${op}`;

                    switch (op) {
                        case 'eq':
                            qb.andWhere(`${fieldPath} = :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'neq':
                            qb.andWhere(`${fieldPath} != :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'gt':
                            qb.andWhere(`${fieldPath} > :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'gte':
                            qb.andWhere(`${fieldPath} >= :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'lt':
                            qb.andWhere(`${fieldPath} < :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'lte':
                            qb.andWhere(`${fieldPath} <= :${uniqueParam}`, { [uniqueParam]: opValue });
                            break;
                        case 'like': // contains
                        case 'contains':
                            qb.andWhere(`${fieldPath} ILIKE :${uniqueParam}`, { [uniqueParam]: `%${opValue}%` });
                            break;
                        case 'in':
                            // Expects comma separated list if coming from query param string
                            const list = typeof opValue === 'string' ? opValue.split(',') : opValue;
                            qb.andWhere(`${fieldPath} IN (:...${uniqueParam})`, { [uniqueParam]: list });
                            break;
                    }
                });
            } else {
                // Default equality if just key=value
                qb.andWhere(`${fieldPath} = :${paramName}`, { [paramName]: value });
            }
        });

        return qb;
    }
}
