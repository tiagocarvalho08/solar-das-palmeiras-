# Módulo de Centros de Custo

## Objetivo
O módulo de **Centros de Custo** gerencia as unidades financeiras para alocação de despesas e orçamentos. É fundamental para a integração contábil e organização fiscal da estrutura empresarial.

## Funcionalidades Principais
*   **Gestão de Códigos**: Cadastro de identificadores fiscais/contábeis.
*   **Status de Ativação**: Controle de visibilidade para uso em novos registros.

## Regras de Negócio
1.  **Unicidade de Código**:
    *   O campo `code` é o identificador chave e deve ser único em todo o sistema.
2.  **Imutabilidade Lógica**:
    *   Embora editáveis, recomenda-se apenas desativar Centros de Custo antigos ao invés de excluí-los, para manter a integridade histórica de registros vinculados (Unidades Organizacionais, etc.).
