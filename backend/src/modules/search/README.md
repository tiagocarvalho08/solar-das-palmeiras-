# Módulo de Busca Global

## Objetivo
O módulo de **Busca (Search)** fornece uma interface centralizada para localizar módulos e recursos dentro da plataforma. Atualmente, atua como um indexador do catálogo de módulos.

## Funcionalidades Principais
*   **Busca de Módulos**: Localização de módulos instalados via nome, descrição ou palavras-chave.

## Regras de Negócio
1.  **Proxy de Módulos**:
    *   Este módulo atua como um proxy para o `ModulesService`, expondo a funcionalidade de busca para a interface do usuário (TopBar).
2.  **Escopo**:
    *   Retorna apenas módulos aos quais o sistema tem registro (via `module.json`), respeitando (futuramente) regras de visibilidade ou licenciamento.
