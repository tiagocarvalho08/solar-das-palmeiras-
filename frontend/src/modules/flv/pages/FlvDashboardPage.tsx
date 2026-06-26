import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { apiClient } from '../../../core/api/apiClient';
import FlvHeader from '../ui/FlvHeader';
import FlvProgressBar from '../ui/FlvProgressBar';
import FlvStoreCard from '../ui/FlvStoreCard';
import FlvProcessingState from '../ui/FlvProcessingState';

interface Cycle {
    id: string;
    orderDate: string;
    deliveryDate: string;
    status: string;
}

interface StoreSummary {
    id: string;
    storeId: string;
    code: string;
    name: string;
    region: string;
    cd: string;
    manager: string;
    progress: number;
    status: string;
    itemsCount: string;
}

interface DashboardData {
    cycle: Cycle;
    summary: {
        totalStores: number;
        completedStores: number;
        pendingStores: number;
        inProgressStores: number;
        cycleProgress: number;
    };
    stores: StoreSummary[];
}

export const FlvDashboardPage: React.FC = () => {
    const navigate = useNavigate();
    const [data, setData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'TODOS' | 'PENDENTE' | 'EM_ANDAMENTO' | 'CONCLUIDO'>('TODOS');
    const [searchQuery, setSearchQuery] = useState('');
    const [isCreatingCycle, setIsCreatingCycle] = useState(false);
    const [isSubmittingCycle, setIsSubmittingCycle] = useState(false);
    const [newCycleDate, setNewCycleDate] = useState(new Date().toISOString().split('T')[0]);

    const loadDashboard = async () => {
        setIsLoading(true);
        try {
            // Buscar todos os ciclos
            const cyclesRes = await apiClient.get('/flv/cycles');
            const cycles = cyclesRes.data || [];

            if (cycles.length === 0) {
                // Não há nenhum ciclo: exibe tela de "criar novo"
                setData(null);
                setIsLoading(false);
                return;
            }

            // 1. Verificar se existe algum ciclo ativo em andamento
            const activeCycle = cycles.find((c: any) => c.status === 'EM_ANDAMENTO');

            if (activeCycle) {
                // Existe ciclo em andamento! Abre ele logo (mesmo que seja de outro dia)
                const dashRes = await apiClient.get(`/flv/cycles/${activeCycle.id}/dashboard`);
                setData(dashRes.data);
                return;
            }

            // 2. Se não houver ativo, verificar se existe algum ciclo com a data de hoje (mesmo concluído)
            const todayStr = new Date().toLocaleDateString('pt-BR');
            const cycleOfToday = cycles.find((c: any) => formatLocalDate(c.orderDate) === todayStr);

            if (cycleOfToday) {
                // Existe ciclo de hoje! Abre ele logo
                const dashRes = await apiClient.get(`/flv/cycles/${cycleOfToday.id}/dashboard`);
                setData(dashRes.data);
            } else {
                // Não há ciclo ativo nem ciclo de hoje, mas existem ciclos anteriores -> redireciona para a lista
                navigate('/flv/ciclos');
                return;
            }
        } catch (err) {
            console.error('Erro ao carregar dashboard:', err);
        } finally {
            setIsLoading(false);
        }
    };


    useEffect(() => {
        loadDashboard();
    }, []);


    const handleCreateCycle = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmittingCycle(true);
        try {
            await apiClient.post('/flv/cycles', { orderDate: newCycleDate });
            setIsCreatingCycle(false);
            await loadDashboard();
        } catch (err) {
            console.error('Erro ao iniciar ciclo:', err);
            alert('Não foi possível iniciar o ciclo. Verifique se já existe um ciclo ativo.');
        } finally {
            setIsSubmittingCycle(false);
        }
    };

    const handleConcludeCycle = async () => {
        if (!data) return;
        if (data.cycle.status === 'CONCLUIDO') {
            navigate(`/flv/checkout?cycleId=${data.cycle.id}`);
            return;
        }
        if (data.summary.completedStores < data.summary.totalStores) {
            if (!window.confirm('Atenção: Nem todas as lojas finalizaram seus pedidos. Deseja prosseguir com a consolidação mesmo assim?')) {
                return;
            }
        }
        navigate('/flv/checkout');
    };


    // Formatar data abreviada
    const formatLocalDate = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            date.setMinutes(date.getMinutes() + date.getTimezoneOffset());
            return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
        } catch {
            return dateStr;
        }
    };

    // Filtragem de lojas
    const filteredStores = data ? data.stores.filter(store => {
        const matchesTab = activeTab === 'TODOS' || store.status === activeTab;
        const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              store.code.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    }) : [];

    if (isLoading) {
        return (
            <FlvProcessingState
                title="Carregando painel FLV"
                steps={[
                    'Localizando ciclo ativo...',
                    'Analisando lojas ativas...',
                    'Percorrendo produtos cadastrados...',
                    'Sincronizando pedidos do ciclo...',
                    'Calculando progresso das lojas...',
                    'Preparando cards do dashboard...'
                ]}
            />
        );
    }

    // Estado onde não há ciclo ativo
    if (!data) {
        return (
            <div className="flv-container">
                <FlvHeader title="Gestão Central FLV" hideUser={true} />
                <div className="flv-content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 20px' }}>
                    <div className="flv-card-detail" style={{ maxWidth: '500px', width: '100%', textAlign: 'center', padding: '40px' }}>
                        <div className="flv-logo-badge" style={{ margin: '0 auto 24px', width: '70px', height: '70px', borderRadius: '16px', fontSize: '30px' }}>FLV</div>
                        <h2 style={{ marginBottom: '12px' }}>Nenhum Ciclo Ativo</h2>
                        <p style={{ color: 'var(--flv-gray-medium)', marginBottom: '32px' }}>
                            Atualmente não há nenhum ciclo de compras em andamento. Inicie um novo ciclo para que as lojas possam enviar suas demandas.
                        </p>

                        {!isCreatingCycle ? (
                            <button className="flv-btn" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setIsCreatingCycle(true)}>
                                Iniciar Novo Ciclo
                            </button>
                        ) : (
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
                                    <div style={{ margin: '20px 0' }}>
                                        <FlvProcessingState
                                            title="Criando ciclo"
                                            variant="inline"
                                            steps={[
                                                'Criando ciclo de compras...',
                                                'Analisando lojas ativas...',
                                                'Percorrendo produtos cadastrados...',
                                                'Gerando pedidos das lojas...',
                                                'Calculando sugestões iniciais...',
                                                'Preparando dashboard do ciclo...'
                                            ]}
                                        />
                                    </div>
                                )}
                                <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
                                    <button className="flv-btn flv-btn-outline" style={{ flex: 1, justifyContent: 'center' }} type="button" onClick={() => setIsCreatingCycle(false)} disabled={isSubmittingCycle}>
                                        Cancelar
                                    </button>
                                    <button className="flv-btn" style={{ flex: 1, justifyContent: 'center' }} type="submit" disabled={isSubmittingCycle}>
                                        {isSubmittingCycle ? 'Criando...' : 'Criar Ciclo'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flv-container">
            <FlvHeader 
                title="Gestão Central" 
                subtitle={`Progresso do ciclo · ${data.summary.totalStores} lojas`}
                cycleInfo={formatLocalDate(data.cycle.orderDate)}
                deliveryInfo={formatLocalDate(data.cycle.deliveryDate)}
                actionLink={{ label: 'Ver como gestor de loja →', to: '/flv/gestor' }}
            />

            <div className="flv-content">
                {/* Links auxiliares no topo */}
                <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                    <Link to="/flv/lojas" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--flv-primary)', textDecoration: 'none' }}>⚙ Gerenciar Lojas</Link>
                    <Link to="/flv/produtos" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--flv-primary)', textDecoration: 'none' }}>📦 Gerenciar Produtos</Link>
                    <Link to="/flv/fornecedores" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--flv-primary)', textDecoration: 'none' }}>🤝 Gerenciar Fornecedores</Link>
                    <Link to="/flv/ciclos" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--flv-primary)', textDecoration: 'none' }}>🕒 Histórico de Ciclos</Link>
                </div>

                {data.cycle.status === 'CONCLUIDO' && (
                    <div style={{ backgroundColor: 'rgba(224, 160, 32, 0.08)', border: '1px solid var(--flv-warning)', color: 'var(--flv-warning)', padding: '16px', borderRadius: '8px', marginBottom: '24px', fontWeight: '700', fontSize: '15px' }}>
                        ⚠ Ciclo Concluído: Este ciclo está encerrado e em modo somente leitura. Para realizar novos pedidos ou alterar status, acesse o Histórico de Ciclos para reabri-lo.
                    </div>
                )}

                {/* Bloco de Progresso do Ciclo */}
                <div className="flv-card-detail" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '40px', flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: '300px' }}>
                        <FlvProgressBar 
                            progress={data.summary.cycleProgress} 
                            labelText={`${data.summary.completedStores} de ${data.summary.totalStores} concluíram`}
                            subLabelText={`${data.summary.inProgressStores} em andamento, ${data.summary.pendingStores} pendentes`}
                        />
                    </div>
                    <button 
                        className="flv-btn flv-btn-success" 
                        onClick={handleConcludeCycle}
                        style={{ height: '48px', padding: '0 32px', backgroundColor: data.cycle.status === 'CONCLUIDO' ? 'var(--flv-primary)' : 'var(--flv-success)' }}
                    >
                        {data.cycle.status === 'CONCLUIDO' ? 'Visualizar consolidação' : 'Concluir compras'}
                    </button>
                </div>

                {/* Filtros e Busca */}
                <div className="flv-nav-bar">
                    <div className="flv-tabs">
                        <button className={`flv-tab ${activeTab === 'TODOS' ? 'active' : ''}`} onClick={() => setActiveTab('TODOS')}>
                            Todos ({data.summary.totalStores})
                        </button>
                        <button className={`flv-tab ${activeTab === 'PENDENTE' ? 'active' : ''}`} onClick={() => setActiveTab('PENDENTE')}>
                            Pendentes ({data.summary.pendingStores})
                        </button>
                        <button className={`flv-tab ${activeTab === 'EM_ANDAMENTO' ? 'active' : ''}`} onClick={() => setActiveTab('EM_ANDAMENTO')}>
                            Em andamento ({data.summary.inProgressStores})
                        </button>
                        <button className={`flv-tab ${activeTab === 'CONCLUIDO' ? 'active' : ''}`} onClick={() => setActiveTab('CONCLUIDO')}>
                            Concluídos ({data.summary.completedStores})
                        </button>
                    </div>


                    <input 
                        className="flv-search-input" 
                        type="text" 
                        placeholder="Buscar loja ou código..." 
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Grid de Cards */}
                {filteredStores.length === 0 ? (
                    <div className="flv-card-detail" style={{ textAlign: 'center', padding: '40px', color: 'var(--flv-gray-medium)' }}>
                        Nenhuma loja encontrada para os filtros aplicados.
                    </div>
                ) : (
                    <div className="flv-stores-grid">
                        {filteredStores.map(store => (
                            <FlvStoreCard 
                                key={store.id}
                                code={store.code}
                                name={store.name}
                                region={store.region}
                                cd={store.cd}
                                progress={store.progress}
                                status={store.status}
                                itemsCount={store.itemsCount}
                                onClick={() => navigate(`/flv/loja/${store.storeId}`)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FlvDashboardPage;
