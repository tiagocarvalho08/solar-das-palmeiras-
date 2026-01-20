# Portal de APIs

## Objetivo
O **Portal de APIs** é o hub de documentação técnica da plataforma, fornecendo uma interface centralizada (Swagger UI) para explorar e testar todos os endpoints expostos pelos diversos módulos do sistema.

## Funcionalidades Principais
*   **Agregação de Swagger**: Coleta as definições de API de todos os módulos que possuem a seção `apis` no `module.json`.
*   **Testes In-Browser**: Permite executar requisições HTTP reais diretamente pelo navegador.
*   **Controle de Acesso**: Assegura que apenas APIs para as quais o módulo está ativo e o usuário tem permissão sejam visíveis.

## Como Utilizar (Desenvolvedores)

1.  Acesse o menu **Portal de APIs**.
2.  Selecione o módulo desejado na lista.
3.  Visualize os schemas, métodos (GET, POST, etc.) e exemplos de resposta.

### Adicionar sua API ao Portal
Basta configurar o `module.json` do seu módulo (ver documentação do módulo `Modules`).
