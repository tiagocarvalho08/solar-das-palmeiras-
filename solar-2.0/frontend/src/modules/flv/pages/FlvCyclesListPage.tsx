import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';

interface Cycle {
    id: string;
    orderDate: string;
    deliveryDate: string;
    status: 'EM_ANDAMENTO' | 'CONCLUIDO';
}

export const FlvCyclesListPage: React.FC = () => {
    const navigate = useNavigate();
    const [cycles, setCycles] = useState<Cycle[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [isCreatingCycle, setIsCreatingCycle] = useState(false);
    const [isSubmittingCycle, setIsSubmittingCycle] = useState(false);
    const [newCycleDate, setNewCycleDate] = useState(new Date().toISOString().split('T')[0]);

    const loadCycles = async () => {
        setIsLoading(true);
        try {
            const res = await apiClient.get('/flv/cycles');
            setCycles(res.data || []);
        } catch (err) {
            console.error('Erro ao carregar ciclos:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCycles();
    }, []);

    const handleCreateCycle = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmittingCycle(true);
        try {
            await apiClient.post('/flv/cycles', { orderDate: newCycleDate });
            setIsCreatingCycle(false);
            alert('Novo ciclo criado com sucesso!');
            navigate('/flv/dashboard');
        } catch (err: any) {
            console.error('Erro ao iniciar ciclo:', err);
            const errMsg = err.response?.data?.message || 'Não foi possível iniciar o ciclo. Verifique se já existe um ciclo ativo.';
            alert(errMsg);
        } finally {
            setIsSubmittingCycle(false);
        }
    };

    const handleConcludeCycle = async (id: string) => {
        if (!window.confirm('Tem certeza de que deseja concluir este ciclo?')) {
            return;
        }
        setActionLoadingId(id);
        try {
            await apiClient.post(`/flv/cycles/${id}/conclude`);
            alert('Ciclo concluído com sucesso!');
            await loadCycles();
        } catch (err) {
            console.error('Erro ao concluir ciclo:', err);
            alert('Não foi possível concluir o ciclo.');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleReopenCycle = async (id: string) => {
        if (!window.confirm('Deseja realmente reabrir este ciclo? Lojas poderão pedir e status poderão ser alterados novamente.')) {
            return;
        }
        setActionLoadingId(id);
        try {
            await apiClient.post(`/flv/cycles/${id}/reopen`);
            alert('Ciclo reaberto com sucesso!');
            await loadCycles();
        } catch (err: any) {
            console.error('Erro ao reabrir ciclo:', err);
            const errMsg = err.response?.data?.message || 'Não foi possível reabrir o ciclo. Verifique se já existe outro ciclo ativo em andamento.';
            alert(errMsg);
        } finally {
            setActionLoadingId(null);
        }
    };

    const formatLocalDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
            return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    return (
        <div className="flv-container">
            <FlvHeader title="Histórico de Ciclos" hideUser={true} />

            <div className="flv-content" style={{ maxWidth: '1000px' }}>
                <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Link to="/flv/dashboard" className="flv-btn flv-btn-outline" style={{ padding: '8px 16px', borderRadius: '20px' }}>
                        ← Voltar ao Painel
                    </Link>
                    <button className="flv-btn" onClick={() => setIsCreatingCycle(true)}>
                        Iniciar Novo Ciclo
                    </button>
                </div>

                <div className="flv-card-detail">
                    {isLoading ? (
                        <div style={{ textAlign: 'center', padding: '40px' }}>Carregando histórico de ciclos...</div>
                    ) : cycles.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--flv-gray-medium)' }}>
                            Nenhum ciclo de compras cadastrado no sistema.
                        </div>
                    ) : (
                        <table className="flv-table">
                            <thead>
                                <tr>
                                    <th>Data do Pedido</th>
                                    <th>Previsão de Entrega</th>
                                    <th>Status</th>
                                    <th style={{ textAlign: 'right' }}>Ações</th>
                                </tr>
                            </thead>
                            <tbody>
                                {cycles.map(cycle => {
                                    const isActionLoading = actionLoadingId === cycle.id;
                                    return (
                                        <tr key={cycle.id}>
                                            <td style={{ fontWeight: '700' }}>
                                                {formatLocalDate(cycle.orderDate)}
                                            </td>
                                            <td>
                                                {formatLocalDate(cycle.deliveryDate)}
                                            </td>
                                            <td>
                                                <span 
                                                    style={{ 
                                                        fontWeight: '700',
                                                        fontSize: '12px',
                                                        padding: '4px 10px',
                                                        borderRadius: '20px',
                                                        backgroundColor: cycle.status === 'CONCLUIDO' ? 'rgba(46, 138, 78, 0.08)' : 'rgba(224, 160, 32, 0.08)',
                                                        border: cycle.status === 'CONCLUIDO' ? '1px solid var(--flv-success)' : '1px solid var(--flv-warning)',
                                                        color: cycle.status === 'CONCLUIDO' ? 'var(--flv-success)' : 'var(--flv-warning)'
                                                    }}
                                                >
                                                    {cycle.status === 'CONCLUIDO' ? 'Concluído' : 'Em andamento'}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                    {cycle.status === 'EM_ANDAMENTO' ? (
                                                        <>
                                                            <button 
                                                                className="flv-btn" 
                                                                style={{ padding: '6px 12px', fontSize: '13px' }}
                                                                onClick={() => navigate('/flv/dashboard')}
                                                                disabled={isActionLoading}
                                                            >
                                                                Acessar painel
                                                            </button>
                                                            <button 
                                                                className="flv-btn flv-btn-success" 
                                                                style={{ padding: '6px 12px', fontSize: '13px' }}
                                                                onClick={() => handleConcludeCycle(cycle.id)}
                                                                disabled={isActionLoading}
                                                            >
                                                                Concluir
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button 
                                                                className="flv-btn flv-btn-outline" 
                                                                style={{ padding: '6px 12px', fontSize: '13px' }}
                                                                onClick={() => navigate(`/flv/checkout?cycleId=${cycle.id}`)}
                                                                disabled={isActionLoading}
                                                            >
                                                                Visualizar
                                                            </button>
                                                            <button 
                                                                className="flv-btn flv-btn-outline" 
                                                                style={{ padding: '6px 12px', fontSize: '13px', borderColor: 'var(--flv-warning)', color: 'var(--flv-warning)' }}
                                                                onClick={() => handleReopenCycle(cycle.id)}
                                                                disabled={isActionLoading}
                                                            >
                                                                Reabrir
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
            {isCreatingCycle && (
                <div className="flv-modal">
                    <div className="flv-modal-content" style={{ maxWidth: '400px' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Iniciar Novo Ciclo</h3>
                        <form onSubmit={handleCreateCycle} style={{ textAlign: 'left' }}>
                            <div className="flv-form-group">
                                <label>Data do Ciclo (Pedido)</label>
                                <input 
                                    className="flv-form-control" 
                                    type="date" 
                                    value={newCycleDate} 
                                    onChange={e => setNewCycleDate(e.target.value)} 
                                    required 
                                />
                            </div>
                            {isSubmittingCycle && (
                                <div style={{ margin: '16px 0', fontSize: '13px', color: 'var(--flv-gray-medium)' }}>
                                    Criando ciclo de compras...
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                                <button 
                                    className="flv-btn flv-btn-outline" 
                                    style={{ flex: 1, justifyContent: 'center' }} 
                                    type="button" 
                                    onClick={() => setIsCreatingCycle(false)} 
                                    disabled={isSubmittingCycle}
                                >
                                    Cancelar
                                </button>
                                <button 
                                    className="flv-btn" 
                                    style={{ flex: 1, justifyContent: 'center' }} 
                                    type="submit" 
                                    disabled={isSubmittingCycle}
                                >
                                    {isSubmittingCycle ? 'Criando...' : 'Criar Ciclo'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlvCyclesListPage;

