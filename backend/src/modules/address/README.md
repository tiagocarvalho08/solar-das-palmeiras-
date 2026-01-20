# Módulo de Endereços (Address)

## Objetivo
O módulo de **Endereços** fornece uma base de dados unificada de logradouros (Address Master) e instâncias de uso (Address), permitindo padronização e reuso de dados geográficos em toda a plataforma.

## Funcionalidades Principais
*   **Base Mestra (Correios DB)**: Gestão de CEPs, Logradouros, Bairros, Cidades e Estados.
*   **Instâncias de Endereço**: Criação de vínculos específicos (Número, Complemento) apontando para um registro mestre.
*   **Status**: Controle de ativação de endereços.

## Regras de Negócio
1.  **Segregação**:
    *   `AddressMaster`: Dados públicos/genéricos (Ex: Av. Paulista, 1000 - São Paulo).
    *   `Address`: Dados privados/específicos (Ex: Número 1500, Apt 42).
2.  **Referência Obrigatória**:
    *   Todo `Address` deve apontar para um `AddressMaster` ativo.
3.  **Vínculo Many-to-Many**:
    *   Módulos consumidores (como `OrganizationalUnits`) podem se vincular a múltiplos endereços.
