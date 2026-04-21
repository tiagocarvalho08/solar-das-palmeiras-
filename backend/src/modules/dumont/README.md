# Dumont AI Module

Módulo de orquestração de atendimento inteligente (Dumont AI), projetado para guiar usuários através de fluxos de trabalho estruturados (steps), permitindo intervenções manuais de administradores e geração automática de artefatos (planos e protótipos).

## Funcionamento

O Dumont opera baseado em um **Orquestrador** (`DumontOrchestratorService`) que gerencia a transição entre estados e passos (steps). Cada atendimento gera um `Workflow`, que possui múltiplas `StepExecutions`.

- **Workflows**: Representam uma sessão de atendimento completa. Podem estar nos estados `PENDING`, `RUNNING`, `COMPLETED`, `CANCELLED` ou `SUSPENDED`.
- **Steps**: Definições estáticas dos passos do atendimento (ex: "Coleta de Requisitos", "Geração de Protótipo").
- **Step Executions**: A instância de execução de um step dentro de um workflow.

### Fluxos Principais
1. **Automático**: O orquestrador guia o usuário enviando perguntas e processando respostas.
2. **Suspenso (SUSPENDED)**: Quando o Dumont aguarda uma ação do usuário ou administrador, o chat é liberado e a execução pausada.
3. **Intervenção**: Um administrador pode assumir o controle de um step, enviando artefatos manuais (Links, Markdown ou HTML) e decidindo o próximo passo.

---

## Guia de Integração via API

Para interagir com o Dumont programaticamente, utilize os endpoints abaixo.

### 1. Identificar o Estado e Step Atual

Para saber em qual passo o atendimento se encontra e qual o status global:

**Endpoint:** `GET /dumont/:workflowId`
- **Descrição:** Retorna os detalhes completos do workflow, incluindo as mensagens e o histórico de execuções de steps.
- **Como identificar o step atual:** Procure no array `step_executions` o item que possui `status: "RUNNING"`, `"PENDING"` ou `"SUSPENDED"`. O objeto `step` anexo conterá o título e ID da fase atual.

---

### 2. Responder ao Step (Lado do Usuário)

Quando o Dumont faz uma pergunta ou aguarda input do cliente:

**Endpoint:** `POST /dumont/message/:workflowId`
- **Body:** `{ "content": "Texto da resposta" }`
- **Ação:** O orquestrador recebe o texto, registra como mensagem do usuário e decide se avança para o próximo step ou executa uma lógica interna.

---

### 3. Intervir e Responder (Lado do Administrador)

Para que um administrador defina o resultado de um step ou envie artefatos:

**Endpoint:** `POST /dumont/admin/intervene/:executionId`
- **Params:** `executionId` (ID da execução do step atual, obtido no GET do workflow).
- **Body:**
```json
{
  "artifacts": [
    { "type": "text", "content": "Mensagem informativa" },
    { "type": "link", "content": "https://exemplo.com" },
    { "type": "plan", "content": "# Markdown do Plano" },
    { "type": "prototype", "content": "<html>HTML do Protótipo</html>" }
  ],
  "stayInStep": false,
  "nextStepId": "uuid-do-proximo-step"
}
```
- **Explicação dos campos:**
    - `artifacts`: Lista de conteúdos a serem enviados ao chat. Tipos suportados: `text`, `link`, `plan`, `prototype`, `question`.
    - `stayInStep`: Se `true`, a execução muda para `SUSPENDED`, o chat é liberado para o usuário, mas o step não é concluído.
    - `nextStepId`: (Opcional) Força o workflow a seguir para um step específico após a conclusão deste.

---

### 4. Interromper Execução

Para pausar o processamento automático do lado do Dumont e liberar o campo de texto para o usuário:

**Endpoint:** `POST /dumont/:workflowId/stop`
- **Descrição:** Coloca a execução atual em estado `SUSPENDED`. Isso permite que o usuário envie mensagens livremente sem que o bot tente processar o próximo passo automaticamente até que haja uma nova intervenção ou lógica de retomada.

---

### 5. Consultar Workflows Pendentes (Workers)

Para que workers externos (agentes automáticos) identifiquem quais atendimentos precisam de processamento:

**Endpoint:** `GET /dumont/pending`
- **Descrição:** Retorna uma lista simplificada de workflows ativos que possuem passos automatizados (`GenericStep`) aguardando execução (status `PENDING` ou `RUNNING`).
- **Retorno:**
```json
[
  { "id": "uuid-1", "title": "Chat Requisitos" },
  { "id": "uuid-2", "title": "Chat Protótipo" }
]
```

---

## Estratégia de Deleção Lógica

Os chats excluídos via `DELETE /dumont/:workflowId/delete` não são removidos fisicamente. O campo `is_deleted` é marcado como `true`. Para listá-los, utilize o filtro no histórico:
`GET /dumont/history/:userId?deleted=true`

---

## Exemplo de Integração (Python)

Abaixo, um exemplo de como um script externo em Python pode se conectar ao Dumont utilizando a biblioteca `requests`.

```python
import requests

BASE_URL = "http://localhost:3000" # Ajuste conforme seu ambiente
USERNAME = "seu_usuario"
PASSWORD = "sua_senha"

def get_auth_token():
    response = requests.post(f"{BASE_URL}/v1/auth/login", json={
        "username": USERNAME,
        "password": PASSWORD
    })
    response.raise_for_status()
    return response.json()["accessToken"]

def interact_with_dumont():
    token = get_auth_token()
    headers = {"Authorization": f"Bearer {token}"}
    
    # 1. Iniciar ou obter um workflow
    # Note: O ID do usuário deve ser o seu UUID no sistema
    user_id = "seu-uuid-aqui"
    start_res = requests.post(f"{BASE_URL}/dumont/start", 
                             headers=headers, 
                             json={"title": "Teste via Python", "userId": user_id})
    workflow = start_res.json()
    workflow_id = workflow["id"]
    
    print(f"Workflow iniciado: {workflow_id}")

    # 2. Verificar estado atual
    wf_state = requests.get(f"{BASE_URL}/dumont/{workflow_id}", headers=headers).json()
    
    # Procurar step ativo
    active_step = next((s for s in wf_state["step_executions"] if s["status"] in ["RUNNING", "PENDING", "SUSPENDED"]), None)
    
    if active_step:
        print(f"Step atual: {active_step['step']['title']}")
        
        # 3. Responder ao step
        requests.post(f"{BASE_URL}/dumont/message/{workflow_id}", 
                     headers=headers, 
                     json={"content": "Minha resposta automática via script"})
        print("Mensagem enviada.")

if __name__ == "__main__":
    interact_with_dumont()
```
