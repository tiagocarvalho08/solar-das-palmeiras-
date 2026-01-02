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
1.  **Sincronização de Banco de Dados**: O Backend está configurado com `synchronize: true` (dev). Desativar em produção.
2.  **Paridade Frontend-Backend**: Ao criar features novas, manter a simetria de módulos entre as duas pontas.

Para detalhes sobre como adicionar novos módulos, consulte o [Guia de Criação de Módulos](file:///C:/Users/uliss/.gemini/antigravity/brain/dac18d73-e114-492f-b6a8-db8cb4efb942/module_creation_guide.md).
