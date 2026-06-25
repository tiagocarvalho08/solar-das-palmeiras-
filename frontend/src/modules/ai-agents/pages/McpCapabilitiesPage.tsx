import React, { useState, useEffect } from 'react';
import { apiClient } from '../../../core/api/apiClient';
import { Toggle } from '../../../core/ui/Toggle';

interface McpCapabilitiesPageProps {
    showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface Capability {
    id: string;
    name: string;
    description: string;
    active: boolean;
}

export const McpCapabilitiesPage: React.FC<McpCapabilitiesPageProps> = ({ showToast }) => {
    const [capabilities, setCapabilities] = useState<Capability[]>([]);
    const [loading, setLoading] = useState(true);

    const loadCapabilities = async () => {
        try {
            const res = await apiClient.get('/ai-agents/mcp/capabilities');
            setCapabilities(res.data || []);
        } catch (error) {
            console.error('Erro ao ler capacidades:', error);
            showToast('Erro ao ler capacidades do MCP.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCapabilities();
    }, []);

    const handleToggle = async (id: string, name: string, currentActive: boolean) => {
        try {
            const newActive = !currentActive;
            await apiClient.put(`/ai-agents/mcp/capabilities/${id}/toggle`, { active: newActive });
            
            // Atualiza o estado local
            setCapabilities(prev => prev.map(c => c.id === id ? { ...c, active: newActive } : c));
            
            showToast(
                newActive 
                    ? `Capacidade '${name}' ativada com sucesso!` 
                    : `Capacidade '${name}' desativada com sucesso!`
            );
        } catch (error) {
            console.error('Erro ao atualizar capacidade:', error);
            showToast('Erro ao atualizar capacidade do MCP.', 'error');
        }
    };

    const getFriendlyName = (name: string) => {
        switch (name) {
            case 'drive_list_files': return 'Listar Arquivos';
            case 'drive_read_file': return 'Ler Arquivo de Texto';
            case 'drive_read_pdf': return 'Ler Arquivo PDF';
            case 'drive_write_file': return 'Escrever Arquivo';
            case 'drive_move_file': return 'Mover Arquivo';
            case 'system_send_email': return 'Enviar E-mail';
            default: return name;
        }
    };

    if (loading) {
        return (
            <div className="ai-agents-view-pane" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
                <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Carregando capacidades...</div>
            </div>
        );
    }

    return (
        <div className="ai-agents-view-pane" style={{ display: 'block' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '0.825rem', color: 'var(--text-gray)' }}>
                    Total de capacidades: <strong style={{ color: 'var(--text-dark)' }}>{capabilities.length}</strong>
                </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
                {capabilities.map((cap) => (
                    <div 
                        key={cap.id} 
                        style={{
                            backgroundColor: 'white',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            padding: '18px',
                            boxShadow: 'var(--shadow-sm)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
                            <div style={{ paddingRight: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-dark)', margin: 0 }}>
                                        {getFriendlyName(cap.name)}
                                    </h3>
                                    <span style={{
                                        fontFamily: 'monospace',
                                        fontSize: '0.65rem',
                                        backgroundColor: '#f3f4f6',
                                        color: 'var(--text-gray)',
                                        padding: '1px 6px',
                                        borderRadius: '4px',
                                        border: '1px solid #e5e7eb'
                                    }}>
                                        {cap.name}
                                    </span>
                                </div>
                                <p style={{ fontSize: '0.775rem', color: 'var(--text-gray)', lineHeight: 1.4, margin: 0 }}>
                                    {cap.description}
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f3f4f6', paddingTop: '12px', marginTop: '8px' }}>
                            <span 
                                style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 600,
                                    padding: '2px 8px',
                                    borderRadius: '9999px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    backgroundColor: cap.active ? '#d1fae5' : '#f3f4f6',
                                    color: cap.active ? '#065f46' : '#4b5563'
                                }}
                            >
                                <span style={{
                                    width: '5px',
                                    height: '5px',
                                    borderRadius: '50%',
                                    backgroundColor: cap.active ? '#10b981' : '#9ca3af',
                                    display: 'inline-block'
                                }} />
                                {cap.active ? 'Ativo' : 'Inativo'}
                            </span>
                            <div style={{ cursor: 'pointer' }}>
                                <Toggle
                                    checked={cap.active}
                                    onChange={() => handleToggle(cap.id, cap.name, cap.active)}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
