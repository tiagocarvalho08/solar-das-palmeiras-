# SquadForge Digital Platform

Una plataforma web modular y escalable construida con **React (Vite)** y **NestJS**.

![Versão API_v1](https://img.shields.io/badge/version-API__v1-blue.svg) ![Docker](https://img.shields.io/badge/docker-ready-green.svg)

## 🚀 Visão Geral

O **SquadForge** é uma plataforma SaaS modular desenhada para escalabilidade e manutenibilidade. A solução utiliza uma arquitetura baseada em domínios, permitindo que novos módulos sejam "plugados" ao sistema com facilidade, integrando-se automaticamente à navegação, busca global e sistema de permissões.

### Principais Funcionalidades

*   **Modularidade Extrema**: Cada funcionalidade é um módulo isolado com suas próprias rotas, entidades e configurações.
*   **Busca Global Inteligente (`Ctrl + K`)**: Navegue rapidamente por qualquer módulo, tela ou funcionalidade do sistema.
*   **API Portal (`/apis`)**: Documentação interativa e agrupada de todas as APIs disponíveis, gerada automaticamente via Swagger.
*   **Design System Premium**: Interface moderna, responsiva e consistente construída com TailwindCSS.
*   **Sistema de Configuração Dinâmica**: Módulos podem registrar configurações que são renderizadas automaticamente na UI.

---

## 🛠️ Módulos Disponíveis

A plataforma na versão `API_v1` conta com os seguintes módulos:

| Módulo | Descrição |
| :--- | :--- |
| **Users** | Gestão completa de usuários, autenticação e perfis. |
| **Tasks** | Gerenciamento de tarefas (Kanban/Lista). |
| **Audit** | Rastreabilidade total de ações no sistema (Quem, Quando, O Quê). |
| **Notifications** | Sistema multicanal de notificações com importação via CSV. |
| **DbEditor** | Visualizador e editor de tabelas do banco de dados (Admin). |
| **Organizational Unit** | Gestão da hierarquia corporativa (Árvore de UOs). |
| **Positions** | Cadastro de cargos e carreiras. |
| **Cost Centers** | Gestão financeira de centros de custo. |
| **Address** | Base de endereços e integração com CEP. |
| **Customization** | Personalização visual (Cores, Logo) da plataforma. |
| **Configuration** | Central de parâmetros do sistema. |

---

## 🚀 Como Rodar

O projeto foi desenhado para ser executado via **Docker**, garantindo ambiente consistente e setup zero.

### Opção 1: Docker (Recomendado)

1.  **Pré-requisitos**: Docker e Docker Compose instalados.
2.  **Iniciar a aplicação**:
    ```bash
    docker-compose up -d --build
    ```
    > O comando acima sobe o Banco de Dados, Backend (com Migrations automáticas) e Frontend.

3.  **Acessar a Plataforma**:
    - **Frontend (App)**: `http://localhost:5173`
    - **Backend (API)**: `http://localhost:3000`
    - **API Docs (Swagger)**: `http://localhost:3000/docs`
    - **Banco de Dados**: Porta `5432`

### Opção 2: Instalação Manual

Se precisar rodar os serviços individualmente para desenvolvimento específico:

**Backend:**
```bash
cd backend
npm install
npm run start:dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

---

## 🏗️ Arquitetura e Desenvolvimento

### Estrutura do Projeto (Monorepo Virtual)

*   **`backend/`**: API NestJS modular.
    *   `src/modules/`: Contém cada domínio de negócio.
    *   `module.json`: Manifesto obrigatório para cada módulo (define rotas, versão e metadados).
*   **`frontend/`**: SPA React + Vite.
    *   `src/modules/`: Espelha a estrutura do backend.
    *   `src/core/ui/`: Biblioteca de componentes (Design System).

### Criando um Novo Módulo

1.  **Backend**:
    *   Gere o módulo (`nest g module modules/nome`).
    *   Crie o arquivo `module.json` na raiz do módulo (essencial para busca global).
    *   Implemente Controller, Service e Entity.
    *   Adicione decorators `@ApiTags` e `@ApiOperation` para documentação automática.

2.  **Frontend**:
    *   Crie a pasta correspondente em `frontend/src/modules/nome`.
    *   Implemente as telas e registre as rotas.

### Banco de Dados & Migrations

O projeto usa **TypeORM** com migrations automáticas no ambiente de desenvolvimento Docker.

*   `npm run migration:generate src/modules/[nome]/migrations/[Descricao]` - Gera migration para um módulo.
*   `npm run migration:run` - Aplica alterações pendentes.

---

## 🧪 Testes e Validação

1.  **Portal de APIs**: Acesse `/apis` no frontend para ver e testar todos os endpoints agrupados por módulo.
2.  **Busca**: Use `Ctrl + K` para testar a indexação dos módulos.
3.  **Responsividade**: O layout se adapta automaticamente para mobile (Sidebar vira Drawer).

---

## 📄 Licença

SquadForge Digital Platform - Todos os direitos reservados.
