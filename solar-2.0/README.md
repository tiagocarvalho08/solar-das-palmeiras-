# Modular Web Platform

A scalable, modular web platform built with **React (Vite)** and **NestJS**.

### 🔄 Changelog Recente (2026-07-20)
* **Módulo Nutep (v1.0.0):**
  * Implementação do módulo de extração inteligente de exames via GPT OCR (`POST /nutep/exames/extract`).
  * Suporte a envio de laudos evolutivos tanto via Multipart/form-data (`files`) quanto JSON Base64 (`images`).
  * Retorno estruturado de dados bioquímicos com datas padronizadas (`DD/MM/AAAA`), valores decimais unificados e tratamento de múltiplas colunas de laudo evolutivo.
  * Integração com o `ConfigurationService` para gerenciamento dinâmico de chave de API e modelo OpenAI via painel administrativo ("Configurações Nutep"), com herança automática e fallback para outras chaves do sistema.
  * Auditoria de operações integrada com `AuditService` sob o escopo `nutep_exam_extraction`.
* **Módulo FLV (v1.2.0):**
  * Correção no cálculo de evolução de respostas das lojas no dashboard da coordenação. Agora, itens com status `CANCELADO` também são contabilizados como respondidos, permitindo que a evolução alcance 100%.
* **Módulo Dumont (v2.3.0):**
  * Implementação de persistência e seleção automática da última conta ativa acessada utilizando `localStorage` nas páginas de Home, Chat e Extrato do Dumont.
  * Atualização dos status de entrega disponíveis no extrato de lançamentos para: `Entregue` (`DELIVERED`), `Aguardando aprovação` (`PENDING_APPROVAL`), `Em andamento` (`IN_PROGRESS`) e `Backlog` (`BACKLOG`). Mapeamento visual das Badges atualizado de acordo com o Design System.

### 🔄 Changelog Recente (2026-07-13)
* **Automação de Banco de Dados Local (v1.4.0):**
  * Desenvolvidos scripts utilitários em `/scripts/backup-db.ps1/.sh`, `/scripts/restore-db.ps1/.sh` e `/scripts/reset-db.ps1/.sh` para realizar backup, restauração e System Reset de bancos de dados locais.
  * Corrigida de forma preventiva a codificação e lógica de inicialização de múltiplos bancos no script `init-multiple-dbs.sh` do repositório, integrando a limpeza automatizada `fix-lf.ps1`.
* **Gestão de Execuções e Concorrência (AI Agents) (v1.3.0):**
  * Implementada proteção temporal contra condições de corrida no cleanup automático de execuções em `paused_for_approval` (tolerância de 30 segundos usando `updatedAt`).
  * Atualização de status para `running` executada preventivamente antes da chamada ao MCP Gateway para evitar remoção prematura em transições concorrentes.
* **Customização de Topbar (v1.0.0):**
  * Adicionado suporte a personalização dinâmica da cor de fundo da Topbar no painel de configurações do sistema (Customization).
  * Incluídos novos campos e migration (`AddTopbarColorToSettings`) no backend, persistindo a propriedade `topbarColor`.
  * Integrada a propriedade `--topbar-color` no `ThemeContext` e no componente `TopBar` da interface web.
* **Ajustes de Design e Assets:**
  * Removido overlay escurecido na tela de login `LoginPageV2` para melhorar legibilidade.
  * Atualização dos assets de identidade visual (`logo.png`, `logo3.png` e imagens de fundo em `frontend/public/mitfokus`).

### 🔄 Changelog Recente (2026-06-26)
* **Dumont AI (v2.2.0):** Atualização do prompt de refinamento (`entendendo_demanda.md`) para a versão `V1.3.0`. Implementada decomposição automática de demandas compostas em histórias de usuário (HUs) atômicas, estruturação de estimativas de créditos individualizadas por HU, e adição das seções obrigatórias "Inferências Adotadas" e "Pontos em Aberto" em caso de prosseguimento com lacunas.

### 🔄 Changelog Recente (2026-06-25)
* **FLV (v1.0.0):** Adicionado módulo operacional de Frutas, Legumes e Verduras com gestão central de ciclos, pedidos por loja, consolidação por fornecedor, portal público de fornecedor e importação/exportação JSON para lojas, produtos e fornecedores. Incluídos histórico de consumo, manutenção de estoque atual por loja, recálculo de sugestões, relatório CSV de importação e projeção de estoque com entradas futuras confirmadas por data de entrega.

## 🚀 Getting Started

O projeto está configurado para rodar preferencialmente via **Docker**, garantindo que todas as dependências (Banco de Dados, Backend e Frontend) subam corretamente com uma única linha de comando.

### 🐳 Rodando com Docker (Ambiente Local)

O ambiente local foi segregado em stacks independentes para permitir flexibilidade total e evitar conflitos:

1.  **Infra (`infra/docker/docker-compose.infra.yml`)**: Base compartilhada (Proxy Nginx + PostgreSQL Multi-DB).
2.  **Admin / Core (`infra/docker/docker-compose.admin.yml`)**: O painel administrativo principal.
3.  **Sandbox (`infra/docker/docker-compose.sandbox.yml`)**: Ambiente de testes isolado.

#### Como Iniciar

Para subir o ambiente completo (Proxy Nginx + Banco + Backend + Frontend), utilize a combinação dos arquivos de infraestrutura e aplicação:

```bash
# Iniciar stack completo (Nginx, Postgres, Backend, Frontend)
docker-compose -f docker-compose.infra.yml -f docker-compose.yml -f docker-compose.override.yml up -d --build
```

#### 🔄 Atualização do Ambiente (Recomendado)

Para garantir que todas as migrations e dependências sejam aplicadas corretamente ao atualizar o código, utilize o script de automação na raiz do projeto:

```powershell
# No PowerShell (Admin), execute:
powershell -ExecutionPolicy Bypass -File scripts/update_docker.ps1
```

O script solicitará que você selecione o ambiente desejado:
- **1**: Core (Admin)
- **2**: Sandbox
- **3**: Bravo

> [!IMPORTANT]
> O uso do script é a forma homologada de atualizar o ambiente, pois ele gerencia o ciclo de vida completo dos containers, executa o build das imagens e valida o estado do banco de dados.


#### Acessar a Plataforma:
- **URL Local**: [http://localhost:8080](http://localhost:8080) (ou via proxy se configurado no hosts)
- **Credenciais Iniciais**: `admin` / `admin123`

---

### 📦 Módulos de Cliente (`\client\`)

O diretório `\client\` na raiz do projeto contém módulos **específicos de cliente** que são isolados do Core da plataforma. Essa separação permite que customizações de clientes sejam versionadas e mantidas de forma independente.

#### Estrutura

```
client/
├── backend/
│   └── modules/
│       └── campaigns/          # Módulo de Campanhas BRAVO
│           ├── campaigns.module.ts
│           ├── campaign.entity.ts
│           ├── campaigns.service.ts
│           ├── campaigns.controller.ts
│           ├── migrations/
│           ├── jobs/
│           ├── dto/
│           ├── entities/
│           └── module.json      # Manifesto de descoberta dinâmica
└── frontend/
    └── modules/
        └── campaigns/          # UI do módulo de Campanhas
            ├── CampaignsModule.tsx
            ├── api/
            ├── ui/
            └── i18n/
```

#### Como Funciona: Overlay via Docker

Os arquivos de cliente ficam **fisicamente** em `\client\`, mas durante o build/execução são **montados/copiados** para `src/modules/client/` dentro do container. Isso preserva todos os imports relativos originais sem nenhuma alteração no código do módulo.

| Ambiente | Mecanismo | Detalhes |
|:--|:--|:--|
| **Produção (Build)** | `COPY` no Dockerfile | `COPY client/backend/modules/ src/modules/client/` |
| **Dev Local (Docker)** | Volume mount | `../../client/backend/modules:/app/src/modules/client` |

#### Pontos de Integração

Para adicionar um novo módulo de cliente, registre-o em **3 arquivos** do Core:

1. **Backend** — `backend/src/modules/client-registry.ts`: Importar o Module e Entity
2. **Frontend** — `frontend/src/modules/ClientRoutes.tsx`: Adicionar `<Route>` com o componente
3. **Frontend** — `frontend/src/core/i18n/config.ts`: Registrar o namespace de traduções

> [!IMPORTANT]
> Os módulos de cliente **NÃO devem** ser colocados diretamente em `backend/src/modules/` ou `frontend/src/modules/`. Eles devem residir em `\client\` e serão integrados automaticamente pelo Docker.

---

### 🗄️ Banco de Dados V0 (Global Baseline)

O projeto migrou para uma estratégia de **Baseline Único (V0)**. Todas as migrations legadas foram consolidadas para garantir integridade.

#### Resetar Ambiente do Zero (System Reset)
Se precisar limpar o banco de dados local de desenvolvimento e recomeçar, utilize a suite de scripts homologada (que gerará um backup preventivo automático antes de apagar):

No Windows (PowerShell):
```powershell
# Executa o reset completo e inicia novos containers limpos do zero
powershell -ExecutionPolicy Bypass -File scripts/reset-db.ps1
```

No Linux / macOS / Git Bash:
```bash
# Executa o reset completo no shell
bash scripts/reset-db.sh
```

> [!TIP]
> Você pode gerar backups locais manuais a qualquer momento executando `scripts/backup-db.ps1` e restaurá-los usando `scripts/restore-db.ps1` (ou as respectivas versões `.sh` para Bash).
```

---

## 🏗️ Infraestrutura Docker (Produção Multi-Cliente)

A plataforma Eixo utiliza uma arquitetura **multi-cliente** onde cada cliente possui **containers separados** (backend + frontend), construídos a partir de sua **branch Git** específica. Todos compartilham um único PostgreSQL com **bancos de dados isolados** por cliente.

### Arquitetura

```
                    Nginx Proxy (:80)
                   ┌─────────────────────────────────────┐
                   │                                     │
  eixo.localhost ──│──→ eixo_frontend + eixo_backend     │
                   │                                     │
  cliente1.eixo. ──│──→ cliente1_frontend + cliente1_be  │
  localhost        │                                     │
                   └─────────────────────────────────────┘
                              │
                    ┌─────────┴──────────┐
                    │   PostgreSQL       │
                    │  ├── eixo_db       │
                    │  └── cliente1_db   │
                    └────────────────────┘
```

### Mapeamento Branch → Containers → Banco

| Branch Git | Frontend | Backend | Banco | Subdomínio |
|:---|:---|:---|:---|:---|
| `core` | `eixo_frontend` | `eixo_backend` | `eixo_db` | `eixo.localhost` |
| `client1` | `cliente1_frontend` | `cliente1_backend` | `cliente1_db` | `cliente1.eixo.localhost` |

### Como funciona

1. O **Nginx Proxy** recebe todas as requisições na porta 80 (ou 8080 localmente).
2. Baseado no **subdomínio** (`Host` header), roteia para o par `frontend + backend` do cliente correto.
3. Cada par de containers é construído a partir da **branch do cliente** no Git.
4. Cada backend conecta ao seu **banco de dados isolado** no PostgreSQL compartilhado.
5. Chamadas `/api/*` são encaminhadas ao backend; todo o resto vai para o frontend (SPA).

### Estrutura de Diretórios (EC2 / Produção)

```
/opt/eixo/
├── core/                           # git clone (branch: core)
│   ├── backend/
│   ├── frontend/
│   └── Dockerfile.prod (em ambos)
├── client1/                        # git clone (branch: client1)
│   ├── backend/
│   └── frontend/
├── infra/docker/docker-compose.prod.yml         # Orquestra todos os serviços
├── infra/nginx/nginx-proxy-v2.conf             # Roteamento por subdomínio
├── infra/nginx/nginx-proxy.Dockerfile          # Build do container proxy
├── scripts/
│   └── init-multiple-dbs.sh        # Cria bancos de clientes automaticamente
└── postgres_data/                  # Volume persistente do PostgreSQL
```

### 🆕 Adicionar um Novo Cliente

O processo é automatizado via GitOps. Para criar um novo ambiente de cliente (ex: `cliente2`):

#### 1. Preparar a Branch
```bash
git checkout core && git pull
git checkout -b cliente2
```

#### 2. Criar Configuração Docker
```bash
cp infra/docker/docker-compose.sandbox.yml infra/docker/docker-compose.cliente2.yml
```
Substituir `sandbox` por `cliente2` em: container names, DB_NAME, FRONTEND_URL, VITE_API_URL.

#### 3. Criar Workflow de Deploy
```bash
cp .github/workflows/deploy-sandbox.yml .github/workflows/deploy-cliente2.yml
```
Substituir: branch trigger, diretório EC2 (`/opt/eixo-cliente2`), arquivo compose.

#### 4. Atualizar Nginx (`infra/nginx/nginx-proxy-v2.conf`)
Adicionar um novo `server` block para o subdomínio do cliente. Use o bloco do BRAVO como modelo.

#### 5. Atualizar Core (Banco de Dados)
Em `docker-compose.core.yml`, adicionar o banco na lista:
```yaml
POSTGRES_MULTIPLE_DATABASES: sandbox_db,bravo_db,cliente2_db
```

#### 6. Configurar DNS
No painel do provedor DNS de `eixotech.com.br` (Registro.br, Cloudflare, Route53):

| Tipo | Nome | Valor | TTL |
|---|---|---|---|
| **A** | `admin` | `<IP_PUBLICO_EC2>` | 300 |
| **A** | `www` | `<IP_PUBLICO_EC2>` | 300 |
| **A** | `@` | `<IP_PUBLICO_EC2>` | 300 |
| **A** | `sandbox` | `<IP_PUBLICO_EC2>` | 300 |

#### 7. Roteamento de Landing Page (Domínio www)
A plataforma suporta mapeamento dinâmico e oculto para o domínio principal (`www.eixotech.com.br`):
*   **Home**: Acessar `www.eixotech.com.br/` exibe internamente o conteúdo de `/p/home`.
*   **Dinâmico**: Qualquer caminho `www.eixotech.com.br/X` exibe o conteúdo de portal `/p/X`.
*   **Blog**: O caminho `/blog` é uma exceção e mapeia diretamente para o módulo de blog.
*   **Isolamento**: Rotas administrativas (`/login`, `/users`) são bloqueadas ou redirecionadas no domínio `www` por segurança.

#### 8. Deploy
```bash
git add docker-compose.cliente2.yml .github/workflows/deploy-cliente2.yml
git commit -m "setup: environment for cliente2"
git push -u origin cliente2
```

#### 8. SSL (Let's Encrypt)
Após DNS propagado, na EC2 editar `scripts/setup-letsencrypt.sh` e adicionar o novo domínio ao array `DOMAINS`, depois executar:
```bash
sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh
```

**Clientes ativos:** Core (`admin.eixotech.com.br`), Sandbox (`sandbox.eixotech.com.br`), BRAVO (`bravo.eixotech.com.br`)


### 🔄 CI/CD (Deploy Automático)

O deploy é automatizado via **GitHub Actions**. Ao fazer **merge para a branch de um cliente**, o workflow:

1. Conecta via SSH na EC2
2. Faz `git pull` na pasta do cliente
3. Rebuilda os containers do cliente
4. Roda migrations no banco do cliente
5. Reinicia o Nginx Proxy

**Branches monitoradas:**
- `core` → rebuild `eixo_backend` + `eixo_frontend` + nginx-proxy
- `sandbox` → rebuild `sandbox_backend` + `sandbox_frontend`
- `client-bravo` → rebuild `bravo_backend` + `bravo_frontend`

### 🧪 Teste Local

1. Adicione ao arquivo `hosts` (`C:\Windows\System32\drivers\etc\hosts`):
   ```
   127.0.0.1 eixo.localhost
   127.0.0.1 cliente1.eixo.localhost
   ```

2. Inicie os containers:
   ```bash
   docker-compose -f infra/docker/docker-compose.prod.yml up -d --build
   ```

3. Acesse:
   - **Eixo (Core):** `http://eixo.localhost:8080`
   - **Cliente 1:** `http://cliente1.eixo.localhost:8080`

---

### 💻 Instalação Local (Sem Docker)

Se preferir rodar os serviços individualmente:

1.  **Backend**
    ```bash
    cd backend
    npm install
    npm run start:dev
    ```
2.  **Frontend**
    ```bash
    cd frontend
    npm install
    npm run dev
    ```


## 🔄 Changelog Recente (2026-06-24)
* **Gestão de Execuções e Recuperação de Quedas (AI Agents) (v1.1.0):** Implementada governança de execuções órfãs com auto-correção na inicialização do NestJS (`onModuleInit`) para higienizar execuções em `running` ou `paused_for_approval` inconsistentes decorrentes de desligamento inesperado do servidor. Desenvolvidos novos endpoints e lógica de negócios para Cancelamento e Retomada de execuções no backend com persistência auditada via `.save()`. No frontend, adicionada sincronização dinâmica da timeline por execução selecionada (corrigindo bug de visualização estática), além de novos botões contextuais no card de cada execução para interagir com Logs, Retomar e Cancelar.

## 🔄 Changelog Recente (2026-06-19)
* **Integração Portal ↔ Drive via Service (v1.2.0):** Acoplamento limpo do módulo de Portal ao módulo de Drive via injeção interna de dependência (`DriveService`). O salvamento físico no volume de páginas estáticas (`storage/portal/[slug].html`) agora chama síncronamente o Drive para criação ou versionamento centralizado do arquivo HTML correspondente. A desativação ou remoção física da página do Portal também sincroniza sua remoção no Drive (Soft Delete) de forma coordenada.
* **Feedback de Visualização de Arquivo (i18n):** O visualizador de arquivos (Preview) do Drive foi aprimorado no frontend. Arquivos não suportados nativamente para exibição (como HTML e XLSX) agora apresentam a mensagem traduzida via `i18next` ("Não é possível visualizar este tipo de arquivo") em vez do termo de dados em branco genérico.

## 🔄 Changelog Recente (2026-06-11)
* **Email (v2.0.0):** Migração completa para a API do Resend, com suporte a tratamento de Webhooks (Svix) para bloqueio automático de envios rejeitados (bounced/complained). Implementado processamento ativo de cotas (diárias, por minuto e nova cota mensal configurável) garantindo que e-mails que excedam o limite fiquem represados com status `WAITING` e sejam reenfileirados automaticamente.

## 🔄 Changelog Recente (2026-06-02)
* **Dumont (v2.1.0):** Ajuste na lógica de cálculo de média semanal e limites no dashboard de extrato, passando a computar corretamente semanas parciais a partir da data do registro mais antigo na conta. Adicionalmente, corrigido um comportamento na Modal do frontend (Design System) para impedir fechamentos indevidos ao interagir com o componente `DatePicker`.
* **AI Assessment (v2.2.1):** Desmembramento da permissão corporativa em `executive_view` (visualização) e `executive_admin` (operações críticas como exclusão e reprocessamento), incluindo correções no manifesto `module.json` para descoberta automática de permissões.

## 🔄 Changelog Recente (2026-06-01)
* **Gestão de Menus por Grupo de Acesso (v1.0.0):** Implementado módulo completo para configuração de menus dinâmicos e ordenáveis por perfil de acesso (grupos de permissões). Inclui nova tabela auditada `menu_group_items` no PostgreSQL, endpoints REST NestJS para gravação e ordenação baseada na posição do Drag & Drop, consolidação de múltiplos menus do usuário ativo com fallback automático para o padrão corporativo e interface interativa com Drag & Drop nativo via `@hello-pangea/dnd` sem colunas numéricas de ordem.
* **Ajuste de Usabilidade Dumont & TopBar:** Aumentada a largura do combo box de contas ativas no extrato Dumont (usando `w-80 flex-shrink-0`) eliminando sobreposição com o botão de novo lançamento. Adicionada renderização condicional da barra de pesquisa global na `TopBar` baseada na permissão ativa `search_view`.
* **AI Assessment (v2.2.0):** Implementada a funcionalidade de alternar condicionalmente a exibição do módulo **Maturidade em IA** no Dashboard Executivo através das Preferências Globais do painel administrativo (Toggle Switch corporativo) integrando com o `ConfigurationService` de escopo global. Adaptado o grid responsivo de colunas no React para preenchimento harmônico automático da **Matriz de Priorização** em largura completa (`col-span-12`) quando a Maturidade estiver oculta. KPIs de "Áreas" e "Quick Wins" ajustados como componentes estáticos e sem comportamentos de clique (idênticos a "ROI Estimado").

## 🔄 Changelog Recente (2026-05-27)
* **AI Assessment (v1.3.0):** Implementação de operações em lote no painel administrativo (Apagar Todos os Resumos e Reprocessar Entrevistas) com modal de segurança e bloqueio temporizado de 20 segundos. Inclusão dos resumos executivos de todas as entrevistas ao final da exportação do relatório consolidado em PDF.

## 🔄 Changelog Recente (2026-05-27)
* **AI Assessment:** Inclusão de botões rápidos para deleção permanente de entrevistas (com contagem regressiva de segurança) e reenvio de convite, diretamente na tela de listagem administrativa.
* **AI Assessment:** Nova funcionalidade de auditoria que grava 100% da conversa com o usuário no log do sistema antes de confirmar a exclusão.
* **AI Assessment:** Criação da tela administrativa de Exportação, permitindo download em bloco de todas as entrevistas consolidadas em formato `.md`.

## 🔄 Changelog Recente (2026-05-27)
* **Dumont AI:** Suporte nativo a envio de múltiplos arquivos (imagens) no DumontChat via Drag & Drop, colar da área de transferência (Paste) ou seleção manual. As imagens são integradas de forma transparente ao prompt do OpenAI (GPT-4 Vision).
* **Dumont AI:** Otimização arquitetural: O orquestrador agora executa o processamento do LLM em background (Fire-and-Forget), eliminando latência na interface do chat ao enviar mensagens.
* **Dumont AI:** Implementado registro automático no AuditService para falhas de comunicação com LLM, apresentando mensagens amigáveis ao usuário final. Configuração de modo `debug` para logs adicionada globalmente.

## 🔄 Changelog Recente (2026-05-14)
* **AI Assessment:** Integração profunda da Base de Conhecimento Organizacional (`organization_knowledge_base.md`) no motor de entrevista, permitindo que a IA conduza diálogos com contexto operacional completo da empresa.
* **AI Assessment:** Implementada personalização dinâmica de contexto utilizando metadados do participante (Nome, Cargo, Área), eliminando redundâncias na entrevista e aumentando o engajamento através de saudações personalizadas.
* **AI Assessment:** Otimização arquitetural para **OpenAI Prompt Caching** e migração para o modelo **gpt-4o-mini** como padrão, garantindo suporte a volumes massivos de tokens (200k+ TPM) e redução drástica de latência.

## 🔄 Changelog Recente (2026-05-11)
* **AI Assessment:** Implementada a camada de persistência estruturada com extração automática via IA. Ao concluir uma entrevista, o sistema agora processa a conversa via LLM (OpenAI) e popula 9 entidades operacionais (Interviews, Processes, Pains, Frictions, Systems, Activities, Opportunities, Maturity, Insights). 
* **AI Assessment UI:** Lançamento do Dashboard de Insights Operacionais com layout imersivo fullscreen (menu-free), visualização de maturidade IA, matriz de oportunidades priorizadas e mapeamento de fricções interdepartamentais.

## 🔄 Changelog Recente (2026-04-30)
* **Core (SalesPilot):** Lançamento do módulo de Gestão de Leads com Inteligência Artificial. Implementada Timeline Unificada de comunicações (WhatsApp/E-mail), Dashboard inteligente ("O Cérebro") com sugestões de IA para vendedores e integração nativa com o **Dumont Assistant** para refinamento iterativo de mensagens. O módulo segue rigorosamente as diretrizes de governança e isolamento modular.

### 🔄 Changelog Recente (2026-05-11)
* **AI Assessment:** Implementação do motor de extração assíncrona. Ao finalizar uma entrevista, o `AiAssessmentService` orquestra a chamada para a OpenAI utilizando um prompt estruturado (`extraction-prompt.md`) e persiste os insights em 9 entidades relacionadas (Interviews, Processes, Pains, Frictions, Systems, Activities, Opportunities, Maturity, Insights).

### 🔄 Changelog Recente (2026-04-28)
* **Core (Módulo de E-mail):** Migração completa do envio de e-mails para Background Jobs. Implementado sistema de Throttling robusto com configurações dinâmicas de limite diário (`max_emails_per_day`), limite por minuto (`max_emails_per_minute`), intervalo mínimo entre envios (`send_interval_ms`) e controle de ativação global. Fallback automático salvando e-mails com falha em caso de inatividade.

## 🔄 Changelog Recente (2026-04-23)
* **Core (Dumont AI):** Implementada API Externa v2 (`POST /api/v2/external/dumont/workflow/:workflowId/step`) para transição forçada de estados por sistemas externos. A funcionalidade conta com cancelamento automático de steps ativos, suporte a busca por `UUID` ou `key` amigável e registro obrigatório no módulo de Auditoria.

## 🔄 Changelog Recente (2026-04-22)
* **Core (Dumont AI):** Migração para gestão dinâmica de steps via banco de dados. Implementada interface administrativa com Drag & Drop, suporte a chaves únicas e controle de ativação. Orquestrador refatorado para sequenciamento por ordem numérica.
* **Core (Módulo de E-mail):** Implementado Inlining de CSS (juice), Wrapping automático de HTML para e-mails incompletos e registro de auditoria em todas as operações de CRUD de templates, headers e footers.
* **Core (Governança):** Instituída a obrigatoriedade de cabeçalho de última modificação (`/** Última modificação: ... */`) em arquivos do núcleo para melhor rastreabilidade.
* **Core (Cálculos):** Refatorado o método `parseNum` no backend para tratar corretamente separadores de milhar no padrão brasileiro, evitando interpretações errôneas em valores de performance.

## 🔄 Changelog Recente (2026-04-13)
* **Blog:** Atualização da barra de compartilhamento com ícone oficial do WhatsApp (SVG) e ícone de Link. Implementado scroll automático para o topo ao navegar entre posts.
* **Portal:** Inclusão de suporte a link configurável no rodapé do componente FAQ, permitindo redirecionamento para URLs externas ou canais de suporte.

## 🔄 Changelog Recente (2026-03-26)
* **Campanhas (Cliente Bravo):** Implementado layout imersivo fullscreen para o Ranking com suporte a imagem de logo da campanha em largura total, novo campo para definição de texto customizado no rodapé da página.
* **Campanhas (Regras de Cálculo):** Progressão de Ranking atualizada para cálculo Meta - GAP (limitado 0-100), e barra de ferramentas flutuante de impressão ajustada.

## 🔄 Changelog Recente (2026-03-14)
* **Infra:** Correção de HTTPS nos subdomínios (Sandbox/Bravo) e padronização de SSL híbrido, garantindo compatibilidade entre boot local e produção.

## 🔄 Changelog Recente (2026-03-12)
* **Infra:** Ativado suporte oficial a SSL Let's Encrypt nos ambientes de Sandbox e Bravo em produção.
* **Estabilidade:** Otimizado processo de boot e sincronização de APIs para evitar sobrecarga do loop de eventos (Self-DOS).
* **Bug Fix:** Corrigido erro de sincronização de APIs no módulo Background Jobs (Enum de ambiente e URLs internas).
* **Portal:** Implementado Menu Mobile responsivo (Drawer) e correção de layout no componente Stats para evitar quebra em telas pequenas.
* **Drive:** Refinamento do Módulo Drive com suporte a metadados JSONb, rastreamento de usuário por versão, visualização inline e interface de edição.
* **Portal:** Customização de opacidade para o componente Hero, com controles de overlay e transparência no editor de páginas.
* **Segurança:** Refatorado `JwtAuthGuard` para priorizar decorador `@Public()` e garantir acesso a arquivos públicos.

## 🔄 Changelog Recente (2026-03-09)
* **Campanhas:** Correção na confirmação de participantes para limpar automaticamente o campo `observações` após sucesso.

## 🔄 Changelog Recente (2026-03-06)
* **Backend:** Novo Core Module `background-jobs` (TypeORM persistente + Cron) para delegação assíncrona.
* **Campanhas:** Refatorado `CampaignParticipantImportService` para enviar e-mails via filas.
* **Frontend:** Ponto central de administração de rotinas (/background-jobs) com suporte a retry manual de falhas.

## 🔄 Changelog Recente (2026-03-05)

### Refatoração e Arquitetura
- **Módulos por Cliente**: Introduzida a estrutura `/modules/client` para isolar módulos específicos de clientes (ex: `campaigns`).
- **Descoberta Recursiva**: Backend agora suporta varredura recursiva de arquivos `module.json`, permitindo organização multinível de módulos preservando a indexação na busca global e sincronização de permissões.
- **Frontend Consolidation**: Criado `ClientRoutes.tsx` para gerenciar rotas específicas de clientes de forma centralizada.

## 🔄 Changelog Recente (2026-03-03)

### Correções e Melhorias
- **Segurança & Usuários**:
    - **Troca de Senha Forçada**: Implementada funcionalidade de "Forçar troca de senha" no cadastro/edição de usuários. Se marcado, o usuário é redirecionado para um fluxo de troca de senha no primeiro login, exigindo validação via token enviado por e-mail.
    - **Cleanup de Perfil**: Removidas opções obsoletas de "Perfil visível para outros usuários" e "Receber notificações por e-mail" do formulário de usuário para simplificação da interface.
    - **Estabilidade do Backend**: Resolvido problema crítico de inicialização (`MODULE_NOT_FOUND`) causado por inconsistência no diretório de build.

## 🔄 Changelog Recente (2026-03-01)

### Correções e Melhorias
- **Módulo Campanhas (v1.7.0)**:
    - **Isolamento de Dados**: Implementada separação total entre importações de Ranking e Participantes. Importar participantes não desativa mais o ranking atual.
    - **UI Refinada**: Simplificação do `CampaignForm` para foco em dois fluxos distintos (Metas vs Participantes) e integração do processo de importação na tela de monitoramento.
1.  **Módulo Campanhas (v1.6.0)**:
    - **Vitrine**: Implementado endpoint exclusivo `/api/v1/campaigns/vitrine` consolidando em uma query a totalização de participantes (`COUNT(DISTINCT)`) e alcance percentual da meta via conversões (TypeORM `CAST`).
    - **Customização Reativa**: Vitrine e botões estilizados no React via chaves nativas do sistema no `ThemeContext` (Variáveis raiz corporativas `primaryColor`).

## 🔄 Changelog Recente (2026-02-04)

### Correções e Melhorias
1.  **Módulo Kanban (v1.5.1)**:
    - **IA & Automação**: Corrigida a persistência das respostas do ChatGPT.
        - Implementada extração robusta de JSON, permitindo que a IA envie texto explicativo e dados técnicos na mesma mensagem.
        - Desativado o modo JSON estrito da API para conversas mais ricas.
        - Garantida a gravação integral de texto e JSON no chat (comentários).
1.  **Módulo Kanban (v1.3.0)**:
    - **Filtros Avançados**: Implementada barra de filtros expansível no header do board.
        - Filtros por Título/Descrição, Responsável (Assignee), Status (TODO, DOING...), Pontos (Range) e Card Pai.
        - Filtros aplicados localmente com debounce para alta performance.
    - **UI/UX**:
        - Correção do background do workspace para respeitar a variável CSS global (`--background-color`) configurável via módulo de Customization.
        - Desabilitado drag-and-drop enquanto filtros estão ativos para evitar inconsistências visuais.
    - **Internacionalização**: Adicionada tradução completa para os Status do Kanban (Todo, Doing, etc) e labels dos filtros.

### Correções e Melhorias
1.  **Módulo Drive (v1.1.0)**:
    - **Ciclo de Vida**: Implementado sistema de Lixeira (`deleted_at`) e Purga Física (`is_purged`).
    - **Manutenção**: Criada tela de Limpeza de Storage para gestão de arquivos inativos.
    - **UX**: Navegação refinada com instruções de recuperação e ícones distintos para Limpeza (`Wind`).
    - **Bugfixes**: 
        - Corrigida falha no vínculo de `last_version_id` na criação do arquivo.
        - Corrigidos filtros de busca na API para suporte a arquivos inativos (Lixeira).
        - Resolvido loop de restart do backend ajustando tipo `timestamp` explicito.

## 🔄 Changelog Recente (2026-01-22)

### Correções e Melhorias
1.  **Governança de Permissões**: 
    - **Inativação Lógica**: Implementada sincronização automática que inativa (seta `data_fim`) permissões que não constam mais nos manifestos `module.json`.
    - **Segurança Global**: Filtro automático de permissões inativas implementado em todos os métodos de busca do `PermissionsService`.
2.  **UI/UX (DatePicker & Design System)**:
    - **DatePicker**: Substituído trigger simples por Input manual com máscara e navegação por dropdown de Ano/Mês.
    - **Internacionalização**: Componente `DataTable` totalmente internacionalizado (Loading, No Data, Pagination).
    - **Arquitetura**: Validada maturidade do Design System integrado ao módulo de Customization.

## 🔄 Changelog Recente (2026-01-21)

### Correções e Melhorias
1.  **Módulo Email**:
    - **Templates**: Implementada funcionalidade de vínculo de Header e Footer reutilizáveis.
    - **Error Handling**: Padronização de mensagens de erro traduzidas (i18n) no envio e na blocklist.
    - **UX**: Substituído alerta nativo por `ConfirmDialog` no desbloqueio de e-mails.
    - **Infra**: Correção da variável `FRONTEND_URL` para geração correta de links de unsubscribe.

## 🔄 Changelog Recente (2026-01-19)

### Correções e Melhorias
1.  **Módulo Configuration & Email**:
    - **Back/Front**: Implementada lógica de campos condicionais nas configurações.
    - **Email**: Campos de SMTP e Sendgrid agora são exibidos dinamicamente conforme o provedor selecionado.
    - **Dev**: Adicionado suporte a `condition` na interface `ConfigItem`.

## 🔄 Changelog Recente (2026-01-15)

### Correções e Melhorias
1.  **Módulo Notifications**:
    - Implementada abertura de modal de detalhes ao clicar na lista de notificações.
    - Corrigido problema de autenticação (Erro 401) na listagem de notificações (troca de `fetch` por `axios`).
    - **Segurança**: Endpoint de listagem agora força filtragem pelo usuário logado, impedindo visualização de notificações de terceiros.
2.  **Módulo Permissions**:
    - Incluído envio de notificação para o **Solicitante** ao pedir permissão.
    - Incluído envio de notificação para **Solicitante** e **Aprovador** ao reenviar (resubmit) solicitações.
3.  **Módulo Configuration (v1.0.1)**:
    - Adicionada chave de tradução faltante para "Configurações Gerais" (`config.title`).

## 🔄 Changelog Recente (2026-01-14)

### Correções e Melhorias
1.  **Módulo Users**:
    - Adicionada validação de campos obrigatórios no frontend.
    - Melhorado tratamento de erros com exibição de mensagens detalhadas da API.
2.  **Módulo Customization**:
    - Corrigido bug na edição de itens de menu (tabela).
3.  **UI/UX**:
    - Ajustado Z-Index dos Toasts para aparecerem acima de Modais.
    - Reposicionamento dos Toasts para o canto superior esquerdo.
4.  **Módulo Audit**:
    - **Paginação**: Implementada paginação na listagem de logs.
    - **Filtros Avançados**: Adicionados filtros por Data (início/fim), Operação, Módulo, Tabela e Usuário.
    - **Correção**: Implementada validação correta de filtros dinâmicos no backend.
5.  **Internacionalização (i18n)**:
    - Implementado sistema de tradução de erros da API.
    - Adicionado suporte a mensagens de erro personalizadas por módulo.
    - Tradução completa para Português de erros genéricos e específicos (ex: Permissões).

## 🧪 Como Testar


1.  Open your browser at the Frontend URL (e.g., `http://localhost:5173`).
2.  **Dashboard**: Verify the layout and summary cards.
3.  **Buscador**: Pressione `Ctrl + K` para testar a busca global revitalizada.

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

### 📂 Organização de Módulos de Cliente (\client)

Para garantir que a plataforma possa evoluir o núcleo (Core) sem sobrescrever customizações específicas de cada cliente, seguimos uma convenção de diretórios isolados na raiz:

1.  **Localização**: Módulos específicos de clientes devem ser criados dentro de `\client\backend\modules\` e `\client\frontend\modules\` na raiz do projeto.
2.  **Descoberta Automática**: O Backend utiliza um sistema de varredura recursiva que inclui a pasta de cliente. Qualquer subpasta que contenha um arquivo `module.json` será automaticamente:
    - Indexada na **Busca Global** (Ctrl+K).
    - Sincronizada com o sistema de **Permissões (RBAC)**.
    - Registrada no **Portal de APIs**.
3.  **Vantagens**:
    - **Merge facilitado**: Atualizações da branch `sandbox` ou `core` não apagam módulos de cliente, pois eles residem em um path isolado fora da árvore do core.
    - **Governança**: Fica claro o que faz parte do produto base e o que é extensão customizada.
    - **Escalabilidade**: Permite organizar módulos por categorias ou clientes apenas criando novas subpastas em `\client`.

### 🛡️ Governança: Comunicação entre Módulos

Para manter o desacoplamento e a integridade da plataforma, seguimos uma regra de ouro de comunicação:

> [!IMPORTANT]
> **A comunicação entre diferentes módulos (Core ou Cliente) deve ser feita EXCLUSIVAMENTE via API (HTTP/Internal API Calls).**
>
> 1.  **PROIBIDO**: Injetar Repositories ou Services de outros módulos (ex: `CampaignService` injetando `UserRepository`).
> 2.  **POR QUE?**: Isso garante que as regras de negócio, auditoria e, principalmente, as **permissões de acesso (ACL)** do módulo alvo sejam sempre respeitadas.
> 3.  **COMO**: Utilize o `HttpService` ou um cliente centralizado para realizar chamadas para os endpoints do módulo desejado.
> 4.  **EXCEÇÃO**: Somente entidades e interfaces compartilhadas na pasta `shared` podem ser referenciadas globalmente.
> 5.  **VALIDAÇÃO SECUNDÁRIA**: Se uma operação no Módulo A depende de uma API do Módulo B, o sistema deve validar se o usuário possui a permissão necessária para essa chamada secundária e lançar um erro explícito imediatamente caso não possua (**Fail Fast**). Isso evita que o processo prossiga com dados incompletos ou falhe silenciosamente.
> 6.  **CABEÇALHOS DE ARQUIVO**: Toda alteração em arquivos CORE (Backend/Frontend) deve incluir um comentário inicial com a data e hora da última modificação para facilitar o rastreamento manual: `/** Última modificação: YYYY-MM-DD HH:MM */`.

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

### 7. Tratamento de Erros e i18n (Frontend)

O sistema utiliza um padrão centralizado para exibição e internacionalização de mensagens de erro provindas da API.

**Utilitário Central:** `src/core/utils/error.ts` -> `extractErrorMessage(error, t, customMappings)`

1.  **Erros Genéricos**: O utilitário intercepta erros comuns HTTP (ex: 400 Bad Request, 401 Unauthorized) e os traduz automaticamente usando o namespace `common` (`errors.unauthorized`, `errors.validationFailed`, etc.).
2.  **Erros de Negócio**: Para erros específicos do domínio (ex: "Justification should not be empty"), o componente deve passar um objeto `customMappings` mapeando a mensagem do backend para uma chave de tradução do módulo.

**Exemplo de Uso:**
```typescript
import { extractErrorMessage } from '../../../core/utils/error';

// ...
catch (error: any) {
    const errorMap = {
        'Backend Logic Error': t('myModule:errors.specificLogic')
    };
    // Se o erro for genérico, o utilitário resolve.
    // Se for 'Backend Logic Error', ele usa a tradução fornecida.
    toast.error(extractErrorMessage(error, t, errorMap));
}
```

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

### 📚 API Portal & Documentation
O sistema conta com um **Portal de APIs** integrado e documentação automática Swagger.

1.  **Acesso Global**: Acesse `/apis` no frontend para visualizar todos os endpoints disponíveis na plataforma, agrupados por módulo.
2.  **Swagger UI**: Acesse `/docs` no backend para a interface Swagger padrão.
3.  **Grouping Strategy**: O agrupamento de APIs é controlado pelo arquivo `module.json` de cada módulo, utilizando a propriedade `apis.contextPath` para definir quais rotas pertencem a qual módulo.

**Funcionalidades do Portal:**
*   **Visualização Modular**: Endpoints separados por contexto de negócio (ex: Usuários, Auditoria, Custos).
*   **Limpeza Automática**: O sistema remove automaticamente APIs obsoletas ("zumbis") do banco de dados na inicialização.
*   **Documentação Rica**: Detalhes completos de Request/Response via decorators `@nestjs/swagger` (`@ApiTags`, `@ApiOperation`, `@ApiResponse`, etc) aplicados em todos os Controllers e DTOs.

## 🐘 DataBase & Migrations

O projeto utiliza **TypeORM Migrations** para gerenciar o schema do banco de dados de forma modular.

> [!IMPORTANT]
> **Automação**: Ao subir via Docker, as migrations são executadas **automaticamente** durante a inicialização do container backend via script `migration:run`. Não é necessário rodá-las manualmente no dia a dia.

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

## 📡 Diretrizes de Desenvolvimento de APIs
A consistência e a compatibilidade das APIs são pilares fundamentais da plataforma. Siga rigorosamente estas regras ao criar ou alterar endpoints.

### 1. Versionamento (URI Versioning)
Todas as APIs **DEVEM** ser versionadas via URI.
*   **Padrão**: `/api/v{N}/[recurso]`
*   **Exemplo**: `/api/v1/users`
*   **Implementação**: Utilize a estrutura de diretórios e configurações do NestJS para garantir o prefixo correto. Em Controllers, use `@Controller({ path: 'recurso', version: '1' })`.

### 2. Estabilidade e Retrocompatibilidade (Deprecation Policy)
> [!IMPORTANT]
> **NUNCA quebre contratos de API existentes (Breaking Changes).**

Se for necessário alterar drasticamente a assinatura de um endpoint (mudança de tipo de dado, remoção de campo obrigatório, alteração radical de lógica):
1.  **NÃO altere** a versão atual (`v1`).
2.  **CRIE** uma nova versão (`v2`) com a nova assinatura.
3.  Mantenha a versão anterior (`v1`) funcional por um período de tempo razoável para permitir a migração dos clientes.
4.  Marque a versão antiga como depreciada na documentação (`@ApiDeprecated()`).

### 3. Paginação Padronizada
Endpoints de listagem (`findAll`, `search`) **DEVEM** retornar a estrutura padrão `PaginatedResult<T>`:
```typescript
interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    lastPage: number;
  }
}
```
**Nunca** retorne arrays puros (`T[]`) para endpoints paginados.

### 4. Validação e Transformação (DTOs)
*   Use **DTOs** (Data Transfer Objects) para todos os payloads de entrada.
*   Utilize `class-validator` (`@IsString`, `@IsUUID`, etc.) para validação.
*   Utilize `class-transformer` (`@Transform`, `@Type`) para sanitização de dados.
    *   **Exemplo Importante**: Campos opcionais de relacionamento (FKs) devem transformar strings vazias `""` em `null` para evitar erros de banco de dados (`invalid input syntax for type uuid`).
    ```typescript
    @IsUUID()
    @IsOptional()
    @Transform(({ value }) => value === "" ? null : value)
    managerUserId?: string;
    ```
*   O sistema possui `ValidationPipe` global configurado com `transform: true` e `whitelist: true`.

### 5. Padrão de Resposta de Erro (Obrigatório)
Todas as APIs devem, em caso de exceção, retornar o seguinte formato JSON (garantido globalmente pelo `ApiExceptionFilter`):

```json
{
  "code": "BAD_REQUEST",               // Código legível por máquina (UpperSnakeCase)
  "message": "Validation failed",      // Mensagem chave padrão (em Inglês) ou mensagem direta
  "details": ["Campo x é obrigatório"], // Detalhes do erro (string ou array de strings)
  "timestamp": "2023-10-27T10:00:00Z",
  "path": "/api/v1/resource"
}
```

*   **Validação (`class-validator`)**: O filtro converte automaticamente erros de validação para `message: "Validation failed"` e coloca os erros de campo em `details`.
*   **Erros Personalizados**: Ao lançar `BadRequestException` ou similar, prefira passar uma mensagem curta em inglês que possa ser usada como chave de tradução no frontend.

### 6. Documentação Automática (Swagger)
Todo Controller e DTO deve ser documentado para aparecer corretamente no Portal de APIs.
*   Adicione `@ApiTags('Nome do Modulo')` no Controller.
*   Adicione `@ApiOperation({ summary: '...' })` em cada método.
*   Adicione `@ApiResponse({ status: 200, type: ... })` para descrever retornos.
*   Configure corretamente o arquivo `module.json` com o `contextPath` apontando para a versão correta (ex: `/api/v1/users`) para que a API seja indexada no Portal.

---

## 🧪 Testes Unitários e Qualidade (Backend)

Para garantir a estabilidade e a facilidade de manutenção (Clean Architecture), seguimos um padrão rigoroso para testes unitários:

### 1. Estrutura de Diretórios
Todo módulo deve centralizar seus arquivos de teste em uma subpasta chamada `tests/` na raiz do módulo.
*   **Padrão**: `backend/src/modules/[modulo]/tests/[nome].spec.ts`
*   **Motivo**: Mantém a raiz do módulo limpa, focada apenas na lógica de produção, mas mantém os testes próximos o suficiente para facilitar a manutenção.

### 2. Documentação In-Code (Obrigatório)
Diferente de documentações externas, prezamos pela documentação diretamente nos arquivos de teste para que o contexto de validação nunca se perca.
*   **Idioma**: Comentários devem ser em **Português (PT-BR)**.
*   **Formato**: Use blocos de comentário (JSDoc style) antes de cada `it()` ou `describe()` detalhando:
    *   **Teste**: Nome do teste.
    *   **Cenário**: O que está sendo simulado.
    *   **Resultado Esperado**: O que valida o sucesso do teste.

### 3. Execução
Os testes são executados via Jest. Para rodar os testes de um módulo específico:
```bash
npm test -- src/modules/[nome]/tests
```

---

---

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
  "dependencies": [
    { "id": "UUID-DEP", "name": "Módulo Dependente" }
  ],
  "releaseNotes": [
    {
      "version": "1.0.0",
      "notes": ["Release inicial"]
    },
    {
      "version": "1.0.2",
      "notes": ["Correção de bugs", "Melhoria na UI"]
    }
  ],
  "apis": {
    "contextPath": "/api/v1/products"
  }
}
```

*   **id**: UUID único.
*   **version**: Versão atual do módulo (incrementar para forçar atualização no banco e criação de nota de lançamento).
*   **menuItems**: Lista de links que o módulo expõe. Usado para popular a busca global e links rápidos.
*   **releaseNotes**: Notas de lançamento que serão exibidas na página de detalhes do módulo.
*   **apis**: Configuração de integração com o Portal de APIs.
    *   **contextPath**: Prefixo da rota da API (ex: `/api/v1/products`). O sistema usa isso para filtrar quais endpoints do Swagger pertencem a este módulo.
*   **Limpeza Automática (Auto-Cleanup)**: Se um módulo for removido do sistema de arquivos, o backend o removerá do banco de dados no próximo startup.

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

2.  **Implementar Cliente API**: Crie `productsApi.ts` para consumir a rota `/api/v1/products`.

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

 # #   [ v 1 . 2 . 0 ]   A I   A s s e s s m e n t   I m p o r t / E x p o r t 
 -   [ B a c k e n d ]   P D F   g e n e r a t i o n   s e r v i c e   f o r   e x e c u t i v e   r e p o r t s   u s i n g   p d f k i t . 
 -   [ B a c k e n d ]   E n d p o i n t s   a n d   l o g i c   f o r   s t r u c t u r e d   J S O N   i m p o r t / e x p o r t   o f   i n t e r v i e w s . 
 -   [ F r o n t e n d ]   A d m i n   d a s h b o a r d   i n t e g r a t i o n   f o r   B a c k u p   J S O N   a n d   P D F   e x p o r t s .  
 
