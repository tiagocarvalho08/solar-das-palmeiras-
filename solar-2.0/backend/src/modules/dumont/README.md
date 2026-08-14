# Dumont AI Module
Módulo de orquestração de atendimento inteligente (Dumont AI), projetado para guiar usuários através de fluxos de trabalho estruturados (**steps**), permitindo intervenções manuais de administradores e automação via workers externos para geração de artefatos (planos, códigos e protótipos).

## 💡 Funcionamento
O Dumont opera baseado em um **Orquestrador** (`DumontOrchestratorService`) que gerencia a transição entre estados e passos. Cada atendimento gera um `Workflow`, que possui múltiplas `StepExecutions`.

- **Workflows**: Sessão de atendimento completa. Estados: `PENDING`, `RUNNING`, `COMPLETED`, `CANCELLED` ou `SUSPENDED`.
- **Steps**: Definições dinâmicas gerenciadas via Banco de Dados. Possuem `key` única, `order` numérica e flag `is_active`.
  - **GenericStep**: Executa lógicas ou pausas genéricas de orquestração.
  - **AIStep**: Processa o histórico da conversa e o prompt (`manual_md`) interagindo com a IA da OpenAI de forma autônoma.
- **Step Executions**: A instância de execução de um step em um workflow específico.

### ⛓️ Lógica de Sequenciamento
O orquestrador não utiliza mais `predecessor_id`. A sequência é definida pelo campo `order` (ascendente). Steps com `is_active: false` são ignorados automaticamente durante a progressão do workflow.

### ⚠️ Estados de Fluxo (Críticos para Workers)
1. **RUNNING**: O orquestrador está no controle. O campo de input do usuário fica **bloqueado**.
2. **SUSPENDED**: A execução automática parou. O chat é **liberado** para o usuário. Ocorre quando o robô enviou uma **Pergunta** ou o Administrador/Worker acionou `stayInStep: true`.
3. **PENDING**: O step foi criado mas o processamento ainda não começou.

---

## 🛠 Guia de Integração via API

### 1. Consultar Detalhes do Workflow (Contexto)
Para obter o estado atual, histórico de mensagens e progresso dos steps.
**Endpoint:** `GET /api/v1/dumont/:workflowId`

- **Campos importantes:**
    - `messages`: Todo o histórico do chat (essencial para o contexto da IA).
    - `step_executions`: O atual é aquele com status `RUNNING` ou `SUSPENDED`.

---

### 2. Responder ao Step (Usuário)
Simula o envio de uma mensagem pelo cliente final.
**Endpoint:** `POST /api/v1/dumont/message/:workflowId`
- **Body:** `{ "content": "Resposta do usuário" }`

---

### 3. Intervir e Gerar Artefatos (Administrador / Worker)
Enviar mensagens, planos, protótipos ou perguntas interativas.
**Endpoint:** `POST /api/v1/dumont/admin/intervene/:executionId`

- **Exemplo de Body:**
```json
{
  "artifacts": [
    { "type": "text", "content": "Olá! Verifique o plano abaixo." },
    { "type": "plan", "content": "# Título\nConteúdo em Markdown" },
    { "type": "prototype", "content": "<html>Aqui vai o HTML do protótipo</html>" },
    { "type": "question", "content": "Deseja prosseguir?\n# Sim\n# Não" }
  ],
  "stayInStep": true
}
```

- **Regras de Artefatos:**
    - `type: "question"`: Para exibir botões de opção, inicie cada linha da resposta com `#`. O chat fica bloqueado até o clique.
    - `stayInStep: true` (**Retornar e Aguardar**): Mantém o step ativo, muda o status para `SUSPENDED` e libera o chat.
    - `stayInStep: false` (**Retornar e Prosseguir**): Finaliza o step atual e avança o workflow.

---

### 4. Reordenação de Steps (Batch)
Atualiza a ordem de execução de múltiplos steps simultaneamente.
**Endpoint:** `POST /api/v1/dumont/admin/steps/reorder`
- **Body:** `{ "ids": ["uuid-1", "uuid-2", ...] }`
- **Comportamento**: Atribui valores de `order` (0, 10, 20...) sequencialmente baseados na posição do array.

---

### 5. Consultar Workflows Pendentes (Modo Polling)
Utilizado por Workers externos para identificar quem precisa de atenção da IA.
**Endpoint:** `GET /api/v1/dumont/pending`

- **Descrição**: Retorna workflows com steps automatizados aguardando execução (`PENDING` ou `RUNNING`).

---

### 5. Configurações de Repositório e Credenciais
Recupera as chaves de API e URLs do Git de forma centralizada e segura.
**Endpoint:** `GET /api/v1/dumont/config/github`

- **Retorno:**
```json
{
  "repository": {
    "url": "https://github.com/...",
    "base_branch": "main",
    "git_credentials": {
      "username": "oauth2",
      "token": "ghp_...",
      "author_name": "Dumont Worker",
      "author_email": "worker@dumont.ai"
    }
  }
}
```

---

### 6. Transição de Steps via API Externa (Gateway)
Permite que sistemas externos (CRM, ERP, Bots) alterem forçadamente o estado atual do atendimento.
**Endpoint:** `POST /api/v2/external/dumont/workflow/:workflowId/step`

- **Versão:** `v2` (Obrigatório informar o header `x-api-version: 2` ou via prefixo conforme configuração)
- **Body:** 
```json
{ 
  "stepId": "uuid-do-step-ou-key",
  "reason": "Motivo da transição forçada"
}
```
- **Comportamento:**
    1. Cancela execuções ativas do step anterior.
    2. Move o `current_step_id` do workflow.
    3. Dispara a execução do novo step.
    4. Gera log automático no módulo de **Auditoria**.
    5. **Proteção de Integridade**: Validação automática de formato UUID para evitar erros de casting no banco de dados.

---

## 🗑 Apoio Administrativo
- **Deleção Lógica**: Workflows deletados (`is_deleted: true`) podem ser consultados via: `GET /api/v1/dumont/history/:userId?deleted=true`
- **Restauração**: É possível restaurar um atendimento excluído via `POST /api/v1/dumont/:workflowId/restore`.

---

## 🔑 Apêndice: Como gerar um GitHub PAT
1. No GitHub, vá em **Settings** -> **Developer settings**.
2. Clique em **Personal access tokens** -> **Tokens (classic)**.
3. Clique em **Generate new token (classic)**.
4. Escopo: Marque a opção **`repo`**.
5. Copie o token e cole na aba **Configurações** do Dumont Admin.