# Modular Web Platform

A scalable, modular web platform built with **React (Vite)** and **NestJS**.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Installation

1.  **Install Backend Dependencies**
    ```bash
    cd backend
    npm install
    ```

2.  **Install Frontend Dependencies**
    ```bash
    cd frontend
    npm install
    ```

## 🏃‍♂️ Running the Project

You need to run both the backend and frontend terminals simultaneously.

### 1. Start Backend (API)
In a terminal:
```bash
cd backend
npm run start:dev
```
*Server will start at `http://localhost:3000`*

### 2. Start Frontend (UI)
In a **new** terminal:
```bash
cd frontend
npm run dev
```
*App will start at `http://localhost:5173` (check terminal for exact port)*

## 🧪 How to Test

1.  Open your browser at the Frontend URL (e.g., `http://localhost:5173`).
2.  **Dashboard**: Verify the layout and summary cards.
3.  **Tasks Module**:
    - Go to "Tasks" in the sidebar.
    - Click "New Task" to create a record.
    - Verify it appears in the list.
    - Try editing and deleting.

## 📂 Arquitetura da Solução

### 🏗️ Visão Geral
A solução segue uma estrutura **Monorepo** (virtualmente organizada na raiz) dividida em:
- **`backend/`**: API RESTful construída com NestJS.
- **`frontend/`**: SPA (Single Page Application) construída com React e Vite.

### 🎨 Design System
Os componentes do Design System estão centralizados em **`frontend/src/core/ui`**. Esta pasta atua como a biblioteca de componentes reutilizáveis da aplicação.

**Principais Componentes:**
- `DataTable` (Tabelas avançadas), `Modal`, `ConfirmDialog`.
- `Button`, `Input`, `Select`, `DatePicker`, `Badge`.
- `Sidebar` (Atua como Drawer no mobile).

### 🧩 Organização dos Módulos
A aplicação utiliza uma **Arquitetura Modular baseada em Domínios (Feature-based)**. Existe um espelhamento entre os módulos do Frontend e do Backend (`src/modules` em ambos).

**Módulos Principais:**
- `users`: Gestão de usuários e acesso.
- `tasks`: Gerenciamento de tarefas.
- `audit`: Logs de auditoria.
- `customization`: Configurações de sistema.
- `address`, `cost-center`, `organizational-unit`: Cadastros auxiliares.

## ⚙️ Configuration Module System

O sistema possui um módulo centralizado de **Configuração** que permite que outros módulos registrem suas próprias configurações dinamicamente. Essas configurações são persistidas no banco e geram automaticamente formulários na UI.

### Como usar (Backend)

Para adicionar configurações a um módulo, injete o `ConfigurationService` e chame o método `registerModule` no hook `onModuleInit`.

Exemplo:

```typescript
import { ConfigurationService, ConfigurationType } from '../configuration/configuration.service';

// ... class definition
constructor(private configService: ConfigurationService) {}

onModuleInit() {
    this.configService.registerModule({
        key: 'meu-modulo',
        labelI18nKey: 'meu-modulo:titulo',
        items: [
            {
                key: 'limiteMaximo',
                labelI18nKey: 'meu-modulo:config.limite',
                type: ConfigurationType.NUMBER,
                defaultValue: 10,
            },
            {
                key: 'ativarRecurso',
                labelI18nKey: 'meu-modulo:config.ativar',
                type: ConfigurationType.BOOLEAN, // Gera um Toggle
                defaultValue: true,
            }
        ]
    });
}
```

### Tipos Suportados
- `STRING`: Texto livre.
- `NUMBER`: Números inteiros ou decimais.
- `BOOLEAN`: Interruptor (Toggle).
- `MONEY`: Valor monetário formatado.

### Frontend
O frontend descobre automaticamente as configurações registradas e cria as telas de edição. Apenas certifique-se de adicionar as **chaves de tradução** (`i18n`) nos arquivos de locale correspondentes.

### 🛠️ Tech Stack Detalhada

**Frontend:**
- **Framework:** React 19 + Vite + TypeScript.
- **Estilização:** Tailwind CSS v3.4 + Lucide React (Ícones).
- **State/Logic:** React Router Dom v7, Axios, React Hook Form (inferido), i18next.

**Backend:**
- **Framework:** NestJS v11 (Node.js).
- **Dados:** PostgreSQL + TypeORM.
- **Utils:** Class-validator, NestJS CLS (Context).

### ⚠️ Pontos de Atenção
1.  **Sincronização de Banco de Dados**: O Backend NÃO usa mais `synchronize: true`. Agora utilizamos **TypeORM Migrations**.
    - Em ambiente **local** (Docker), as migrations rodam automaticamente ao iniciar o container backend.
    - Em **produção**, você deve executar `npm run migration:run` explicitamente.

## 🐘 DataBase & Migrations

O projeto utiliza TypeORM Migrations para gerenciar o schema do banco de dados de forma modular.

### Comandos Úteis (Backend)

| Comando | Descrição |
| :--- | :--- |
| `npm run migration:run` | Aplica todas as migrations pendentes. |
| `npm run migration:revert` | Reverte a última migration aplicada. |
| `npm run migration:show` | Lista todas as migrations e seu status. |
| `npm run migration:generate src/modules/[nome]/migrations/[NomeDaMudanca]` | Gera uma nova migration baseada nas alterações das entidades do módulo específico. |
| `npm run migration:create src/modules/[nome]/migrations/[NomeDaVazia]` | Cria um arquivo de migration vazio para scripts manuais (ex: seeds). |

> **Nota**: As migrations são geradas **por módulo** (`src/modules/[modulo]/migrations`) para manter a independência.

### Seeding Inicial
O sistema já vem com uma migration de seeding (`SeedDefaultMenu`) que popula os itens de menu padrões para a configuração inicial.

---

Para detalhes sobre como adicionar novos módulos, consulte o guia abaixo:

## 📦 Como Criar um Novo Módulo

Este guia explica como adicionar um novo módulo (ex: `Products`) à plataforma.

### 1. Backend (`/backend`)

1.  **Gerar Estrutura**: Na pasta `backend`, execute:
    ```bash
    npx nest g module modules/products
    npx nest g controller modules/products
    npx nest g service modules/products
    ```

2.  **Definir Modelo**: Crie `src/modules/products/product.model.ts` ou `.entity.ts` com suas classes/interfaces.
    > **Dica**: Use classes para DTOs para garantir que as validações do NestJS funcionem com `class-validator`.

3.  **Implementar Service**: Adicione a lógica de negócios (CRUD) no `products.service.ts`.

4.  **Implementar Controller**: Exponha os endpoints no `products.controller.ts` usando `@Controller('products')`.

5.  **Registrar Configuração (Opcional)**: Se o módulo precisar de configurações dinâmicas, registre-o no `onModuleInit` conforme detalhado na seção [Configuration Module System](#-configuration-module-system).

### 6. 📜 Module Manifest (module.json)

Cada módulo **backend** DEVE possuir um arquivo `module.json` na sua raiz (`src/modules/[nome]/module.json`). Este arquivo funciona como o manifesto do módulo, permitindo que o sistema o descubra, registre suas versões e indexe suas funcionalidades para a busca global.

**Exemplo:**
```json
{
  "id": "UUID-UNICO-GERADO",
  "key": "nome-do-modulo",
  "version": "1.0.0",
  "name": "Nome Legível do Módulo",
  "description": "Descrição detalhada que aparecerá na busca global.",
  "menuItems": [
    {
      "key": "unique-key",
      "labelI18nKey": "module:menu.label",
      "path": "/module-path",
      "icon": "IconName",
      "description": "Descrição específica desta ação/link."
    }
  ],
  "dependencies": ["other-module-key"]
}
```

*   **id**: UUID único.
*   **version**: Versão atual do módulo (incrementar para forçar atualização no banco).
*   **menuItems**: Lista de links que o módulo expõe. Usado para popular a busca global e links rápidos.
*   **description**: Fundamental para a indexação no Search.

> [!IMPORTANT]
> **Busca Global**: Para que uma nova tela ou rota seja encontrada pela busca global (Ctrl+K), ela **DEVE** ser adicionada ao array `menuItems` no `module.json`. Se não estiver lá, o usuário não conseguirá encontrá-la. Sempre que criar uma nova rota navegável, atualize este arquivo e reinicie o backend.

### 2. Frontend (`/frontend`)

1.  **Criar Pasta do Módulo**: Em `src/modules/products`, crie a estrutura:
    ```text
    /products
      /api
        productsApi.ts  # Cliente API
      /ui
        ProductList.tsx # Tela de Listagem
        ProductForm.tsx # Tela de Criação/Edição
        ProductsModule.tsx # Roteador do Módulo
    ```

2.  **Implementar Cliente API**: Crie `productsApi.ts` para consumir a rota `/api/products`.

3.  **Componentes UI**: Desenvolva suas telas em `ui/`. Utilize os componentes compartilhados de `src/core/ui` (ex: `DataTable`, `Button`).

4.  **Configurar Rotas Internas**: Em `ProductsModule.tsx`:
    ```tsx
    import { Routes, Route } from 'react-router-dom';
    // imports...

    export const ProductsModule = () => (
      <Routes>
        <Route index element={<ProductList />} />
        <Route path="new" element={<ProductForm />} />
        <Route path=":id/edit" element={<ProductForm />} />
      </Routes>
    );
    ```

5.  **Registrar Rota Principal**: No `src/App.tsx`:
    ```tsx
    <Route path="products/*" element={<ProductsModule />} />
    ```

6.  **Adicionar ao Menu**: Em `src/core/theme/ThemeContext.tsx` (ou nas configurações via banco de dados):
    ```tsx
    { icon: 'Box', label: 'Products', path: '/products' },
    ```
