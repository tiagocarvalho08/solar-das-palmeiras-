import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { positionsApi } from '../api/positionsApi';
import { DataTable, type ColumnDef } from '../../../core/ui/DataTable';
import { Button } from '../../../core/ui/Button';
import { Badge } from '../../../core/ui/Badge';
import { Plus, Edit } from 'lucide-react';

export const PositionList = () => {
    const navigate = useNavigate();
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const limit = 10;

    const loadData = async () => {
        setLoading(true);
        try {
            const res = await positionsApi.getAll({ page, limit });
            // API returns data array directly or {data, total}?
            // Based on PositionsService findAll: returns array directly? 
            // Implementation uses typeorm find options...
            // Wait, PositionsService.findAll(query) uses `find` with where options. 
            // It might return just an array.
            // But UsersService returns { data, total }.
            // Let's check PositionsService.findAll in backend quickly? I can't.
            // Assuming array for now, or check response structure.
            // If it returns array, total is length. Pagination might not be server-side implemented fully yet?
            // PositionsService: `async findAll(query: any) ... return this.repo.find(...)`. 
            // So it returns just an array. Pagination is likely not implemented in backend service yet.
            // So client-side pagination or just load all?
            // Let's assume load all.
            if (Array.isArray(res.data)) {
                setData(res.data);
                setTotal(res.data.length);
            } else if (res.data && res.data.data) {
                setData(res.data.data);
                setTotal(res.data.total);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [page]);

    const columns: ColumnDef<any>[] = [
        {
            accessorKey: 'name',
            header: 'Nome',
        },
        {
            accessorKey: 'level',
            header: 'Nível',
        },
        {
            header: 'Vigência',
            cell: (row) => {
                const from = row.validFrom ? new Date(row.validFrom).toLocaleDateString() : '';
                const to = row.validTo ? new Date(row.validTo).toLocaleDateString() : 'Indefinido';
                return <span>{from} - {to}</span>;
            }
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: (row) => (
                <Badge variant={row.status === 'ACTIVE' ? 'success' : 'neutral'}>
                    {row.status === 'ACTIVE' ? 'Ativo' : 'Desativado'}
                </Badge>
            ),
        },
        {
            header: 'Ações',
            stickyRight: true,
            cell: (row) => (
                <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`${row.id}/edit`)}>
                        <Edit className="w-4 h-4" />
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Gestão de Cargos</h1>
                <Button onClick={() => navigate('new')}>
                    <Plus className="w-4 h-4 mr-2" />
                    Novo Cargo
                </Button>
            </div>

            <DataTable
                data={data}
                columns={columns}
                loading={loading}
                keyExtractor={(item) => item.id}
                pagination={{
                    page,
                    limit,
                    total,
                    onNext: () => setPage(p => p + 1),
                    onPrev: () => setPage(p => Math.max(1, p - 1))
                }}
            />
        </div>
    );
};
