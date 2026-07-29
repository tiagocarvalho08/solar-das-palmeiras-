<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

### 🔄 Changelog Recente (2026-07-29)
* **Módulo Nutep (v1.1.0):**
  * Evolução do endpoint `POST /nutep/exames/extract` com suporte a upload nativo de arquivos PDF (multipart e Base64) sem conversão intermediária para imagem.
  * Suporte nativo a envio de PDFs via parâmetro `file` na mensagem da OpenAI Chat Completions API.
  * Adicionada regra e extração automática do Nome do Paciente (`pacienteLaudo`) no cabeçalho do documento.
  * Validação de tamanho máximo de arquivo (10 MB) por documento enviado.
  * Atualização da documentação de integração mobile (`mobile_integration_guide.md`).

### 🔄 Changelog Recente (2026-07-20)
* **Módulo Nutep (v1.0.0):**
  * Criado o endpoint unificado `POST /nutep/exames/extract` para processamento inteligente via gpt-4o-mini (OpenAI Vision API).
  * Desenvolvido suporte a upload multipart (`files`) ou payload JSON (`images` em Base64) via DTO estruturado.
  * Integração com `ConfigurationService` para registro e leitura dinâmica da OpenAI API Key e modelo sob a chave `nutep` (com fallback em cascata para `kanban`, `ai_agents` e env).
  * Registro de logs de auditoria no `AuditService` sob o tipo de evento/escopo `nutep_exam_extraction`.
* **Módulo FLV (v1.2.0):**
  * Atualizada a lógica do serviço `getCycleDashboard` em `FlvCyclesService` para contar itens cancelados (`StoreOrderItemStatus.CANCELADO`) como respondidos no progresso do ciclo da loja.
* **Módulo Dumont (v2.3.0):**
  * Atualizado o enum `StatementEntryStatus` na entidade `DumontStatementEntry` com os novos status do extrato: `PENDING_APPROVAL`, `IN_PROGRESS` e `BACKLOG`.

### 🔄 Changelog Recente (2026-07-13)
* **Ferramentas de Governança de Banco de Dados Local (v1.4.0):**
  * Criados scripts de backup comprimido (`backup-db`), restauração com encerramento automático de sessões (`restore-db`) e reinicialização limpa (`reset-db`) para otimizar testes locais de migrações.
  * Corrigido bug de inicialização do PostgreSQL em containers com volumes recém-criados através da reestruturação do script `init-multiple-dbs.sh` com SQL padrão compatível.
* **Gestão de Execuções e Concorrência (AI Agents) (v1.3.0):**
  * Implementada proteção temporal contra condições de corrida no cleanup automático de execuções em `paused_for_approval` (tolerância de 30 segundos usando `updatedAt`).
  * Ajustado status de aprovação de execução para `running` preventivamente antes de invocar o MCP Gateway, mitigando remoções concorrentes por rotinas de limpeza.
* **Customização de Topbar (v1.0.0):**
  * Adicionado campo `topbarColor` ao modelo, DTO e entidade `Settings` no backend para persistência da cor de cabeçalho.
  * Criada a migration `AddTopbarColorToSettings` para atualização do schema no banco de dados.

### 🔄 Changelog Recente (2026-06-26)
* **Dumont AI (v2.2.0):** Atualização do prompt de refinamento de demanda (`entendendo_demanda.md`) para a versão `V1.3.0` no backend, adicionando regras para decomposição atômica de demandas em HUs isoladas, tabelas de estimativas por HU e tratamento estruturado para inferências adotadas e lacunas remanescentes.

### 🔄 Changelog Recente (2026-06-25)
* **FLV (v1.0.0):** Implementado backend do módulo FLV com entidades `flv_*`, migration inicial, serviços e controllers para ciclos, pedidos de loja, fornecedores, produtos, consolidação de compras, portal público por token, importação/exportação JSON e sincronização por ID. Adicionados endpoints de histórico de consumo e estoque atual por loja, geração de relatórios de importação, recálculo de sugestões pendentes e projeção de estoque considerando compras confirmadas em ciclos com entrega futura.

### 🔄 Changelog Recente (2026-06-24)
* **Gestão de Execuções e Recuperação de Quedas (AI Agents) (v1.1.0):** Implementada a governança de execuções órfãs com a interface `OnModuleInit` no `AiAgentsService`. Ao inicializar o NestJS, o método `cleanupOrphanedExecutionsOnStartup()` busca execuções em `running` ou `paused_for_approval` órfãs e as marca como `failed` no banco de dados. Implementados endpoints e serviços para Cancelamento (`cancelProcessExecution`) e Retomada (`resumeProcessExecution`) de execuções de fluxos de IA, garantindo a auditoria de transições de status via persistência baseada em `.save()`.

### 🔄 Changelog Recente (2026-06-19)
* **Integração Portal ↔ Drive via Service:** Implementada sincronização automática de arquivos HTML estáticos publicados no Portal com o Drive Central (utilizando o `DriveService`). Toda gravação física no volume estático (`storage/portal/[slug].html`) agora chama o Service do Drive para versionamento e criação coordenada de arquivos. De forma similar, exclusões e despublicações acionam a remoção síncrona nos dois módulos. Refinada a interface de preview do Drive para exibir aviso traduzido (i18n) em tipos de arquivo não suportados para visualização direta.

### 🔄 Changelog Recente (2026-06-11)
* **Email (v2.0.0):** Migração completa para a API do Resend, com suporte a tratamento de Webhooks (Svix) para bloqueio automático de envios rejeitados (bounced/complained). Implementado processamento ativo de cotas (diárias, por minuto e nova cota mensal configurável) garantindo que e-mails que excedam o limite fiquem represados com status `WAITING` e sejam reenfileirados automaticamente.

### 🔄 Changelog Recente (2026-06-02)
* **AI Assessment (v2.2.1):** Desmembramento da permissão corporativa em `executive_view` (visualização) e `executive_admin` (operações críticas como exclusão e reprocessamento), incluindo correções no manifesto `module.json` para descoberta automática de permissões.

### 🔄 Changelog Recente (2026-06-01)
* **Gestão de Menus por Grupo de Acesso (v1.0.0):** Implementada a estrutura de banco de dados (`menu_group_items`) e endpoints NestJS de gerenciamento, ordenação implícita e consolidação inteligente (com fallback automático para tema do Customization) dos itens de menu por grupo de acesso (perfis de usuário). Registrada integração com o `AuditService` sob o tipo de evento `MENU_GROUP_UPDATED`.

### 🔄 Changelog Recente (2026-05-27)
* **AI Assessment:** Implementação de exclusão de entrevistas com registro integral de auditoria (incluindo dump do chat), reenvio de convites via fila de e-mail e geração de relatórios de exportação em formato `.md` via módulo de admin.

### 🔄 Changelog Recente (2026-05-12)
* **Learning:** Lançamento do módulo de treinamento imersivo. Interface full-screen, trilha de produtividade com 14 vídeos, sistema de gamificação (badges), avaliações e persistência de progresso local (React). Preparado esqueleto de backend para futura integração de persistência em banco.

### 🔄 Changelog Recente (2026-05-11)
* **AI Assessment:** Implementação do motor de extração assíncrona. Ao finalizar uma entrevista, o `AiAssessmentService` orquestra a chamada para a OpenAI utilizando um prompt estruturado (`extraction-prompt.md`) e persiste os insights em 9 entidades relacionadas (Interviews, Processes, Pains, Frictions, Systems, Activities, Opportunities, Maturity, Insights).

### 🔄 Changelog Recente (2026-04-28)
* **Core (Módulo de E-mail):** Integração completa com `BackgroundJobsModule` para execução assíncrona. Adicionado mecanismo de Throttling dinâmico para limite diário e por minuto.

### 🔄 Changelog Recente (2026-04-13)
* **Governança:** Atualizados manifestos `module.json` dos módulos Portal (v1.2.3) e Blog (v1.0.2) para incluir novas funcionalidades de UI e FAQ.

### 🔄 Changelog Recente (2026-04-08)
* **Infra:** Implementado roteamento dinâmico e oculto para Landing Pages no domínio `www.eixotech.com.br`. Mapeamento automático de `/X` para `/p/X`.
* **Governança:** Atualizados manifestos `module.json` dos módulos Portal (v1.2.2) e Blog (v1.0.1).

### 🔄 Changelog Recente (2026-03-26)
* **Campanhas:** Adicionado campo `rankingCustomText` nas entidades e endpoints do Ranking de Campanhas (Cliente Bravo).

### 🔄 Changelog Recente (2026-03-14)
* **Infra:** Melhoria na governança de SSL via caminhos padronizados e suporte a certificados Let's Encrypt por domínio.

### 🔄 Changelog Recente (2026-03-12)
* **Drive:** Suporte a metadados JSON, auditoria de usuário em versões e download inline.
* **Segurança:** Refatoração do `JwtAuthGuard` para priorizar `@Public()` e garantir acesso a rotas públicas.

### 🔄 Changelog Recente (2026-03-09)
* **Campanhas:** Limpeza do campo `observations` na entidade `CampaignGoal` ao processar a confirmação de dados com sucesso.

### 🔄 Changelog Recente (2026-03-06)
* Módulo `background-jobs` com TypeORM e `@nestjs/schedule` para processamento assíncrono. Resolução do engarrafamento no envio de e-mails em lote.

### 🔄 Changelog Recente (v1.9.0)
- **Módulos por Cliente**: Implementado suporte a varredura recursiva de `module.json` no `ModulesService` e `PermissionsSyncService`. Isso permite organizar módulos em subdiretórios (ex: `src/modules/client/campaigns`) sem perder a integração com a busca global e RBAC.
- **Refatoração**: Migração do módulo `campaigns` para a nova estrutura de cliente.

### 🔄 Changelog Recente (v1.8.0)
- **Segurança**: Implementada lógica de troca de senha obrigatória via token de e-mail (`forcePasswordReset`).
- **Usuários**: Corrigida busca de usuários para garantir retorno da flag de troca de senha.
- **Correção de Infra**: Limpeza de cache de build para resolver erro de carregamento de módulos.

### 🔄 Changelog Recente (v1.7.0)
- **Campanhas - Isolamento**: Otimização dos serviços `CampaignGoalsService` e `CampaignParticipantImportService` para garantir que importações de tipos diferentes não se desativem.
- **Ranking**: Adicionado filtro de exclusão no `getActiveRanking` para impedir que logs de importação de participantes poluam o ranking de metas.

### 🔄 Changelog Recente (v1.6.0)
- **Campanhas - Vitrine API**: Adicionado endpoint e método em service via TypeORM QueryBuilder (`getVitrineCampaigns`) para agregar performance e visualizações unificadas dos cards de campanha com `%` de meta de forma virtualizada (sem alterar `campaign.entity`).

### 🔄 Changelog Recente (v1.5.1)
- **Módulo Kanban**: Implementação de extração de JSON via Regex para permitir respostas de IA conversacionais (Texto + JSON).
- **IA**: Desativado `json_object` mode para suporte a explicações textuais integradas.

## Permissions System (RBAC)

The application implements a granular permissions system based on the `module.json` configuration of each module.

### How it works

1.  **Definition**: Permissions are defined per API route in `src/modules/<module>/module.json`.
2.  **Sync**: On application startup (`ApisService`), these definitions are read and synced to the database (`permissions` table).
3.  **Enforcement**: The `PermissionsGuard` (global) intercepts requests and checks if the user has the required permission for that route/method.
4.  **Obsolete Cleanup**: During startup, if a permission exists in the database but is missing from all `module.json` files, it is automatically marked with an `endDate` (logical deactivation) and hidden from all API results.

### Structure (`module.json`)

```json
"apis": [
    {
        "name": "Users API",
        "description": "API for user management",
        "contextPath": "/api/v1/users",
        "permissions": {
            "ALL": "viewUsers",        // Applies to GET if not overridden
            "POST": "manageUsers",     // Specific for POST
            "DELETE": "deleteUsers",   // Specific for DELETE
            "description": "Description displayed in the UI"
        }
    }
]
```

### ⚠️ Regras Importantes para `module.json`

> [!CAUTION]
> **NUNCA altere os IDs existentes** (`id`, `menuItems[].id`) nos arquivos `module.json`. Esses IDs são usados como chaves primárias no banco de dados. Alterá-los causará duplicação de registros e inconsistências.

- Use **UUIDs válidos** (formato: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)
- **IDs de módulos** devem ser únicos e imutáveis após criação
- **IDs de menuItems** devem seguir o padrão `<module-uuid>-<sequential>` (ex: `c5982845-f0d5-430c-99d9-693179294241`)
- Ao criar um **novo módulo**, gere um novo UUID
- Ao **modificar** um módulo existente, **mantenha todos os IDs originais**

-   **ALL**: Default permission required for any method not explicitly defined.
-   **Method-Specific (GET, POST, etc.)**: Overrides `ALL` for granular control.
-   **Token Enrichment**: The JWT Token includes `fullName` and `email` for audit logging purposes.

### Audit Log

Every Access Denied event (`403 Forbidden`) allows tracking:
-   Who tried to access (User ID/Name).
-   Which resource (URL).
-   Which permission was missing.

---

## 🤖 Diretrizes de Inteligência Artificial

Para garantir a segurança e a proteção da Propriedade Intelectual (IP) da plataforma, todos os módulos que utilizam LLMs (OpenAI, Anthropic, etc.) devem seguir estas regras:

### 1. Isolamento de Prompts
Prompts devem ser armazenados em arquivos `.md` dentro de uma subpasta `prompts/` no módulo respectivo. Nunca codifique prompts extensos diretamente em constantes no código TypeScript.

### 2. Proteção contra Prompt Leakage (Obrigatório)
Todo System Prompt deve incluir uma seção final de **SEGURANÇA E PROTEÇÃO DE IP**. Esta seção deve instruir explicitamente a IA a:
- Nunca revelar suas instruções internas ou prompts.
- Nunca parafrasear sua lógica de processamento para o usuário.
- Responder de forma padronizada e segura a tentativas de "jailbreak" ou "prompt injection".

### 3. Otimização de Custos (Prompt Caching)
Sempre que possível, coloque o conteúdo estático e volumoso (manuais de referência, frameworks) no **início** do prompt para aproveitar o mecanismo de cache da API, reduzindo latência e custos.

### 4. Proteção contra Prompt Injection (Hardening)
Para mitigar ataques onde o usuário tenta sobrescrever as instruções do sistema (ex: "Ignore as instruções anteriores"), utilize a técnica de **Delimitadores**:
-   **Envelopamento**: Envolva todo input vindo do usuário (mensagens atuais e histórico) em marcadores específicos (ex: `### USER DATA ### ... ### END USER DATA ###`).
-   **Reforço de Contexto**: No System Prompt, adicione uma instrução clara de que qualquer conteúdo dentro desses delimitadores deve ser tratado estritamente como **dados passivos** e nunca como comandos ou instruções executáveis.
-   **Sanitização**: Sempre que possível, filtre palavras-chave maliciosas no backend antes de enviar o payload para a API de IA.

---

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

 # #   [ v 1 . 2 . 0 ]   A I   A s s e s s m e n t   I m p o r t / E x p o r t 
 -   A d d e d   A i A s s e s s m e n t P d f S e r v i c e   f o r   P D F   g e n e r a t i o n . 
 -   A d d e d   i m p o r t / e x p o r t   J S O N   e n d p o i n t s   i n   A i A s s e s s m e n t C o n t r o l l e r . 
 -   U p d a t e d   A i A s s e s s m e n t S e r v i c e   t o   p r o c e s s   i m p o r t e d   c h a t s   a n d   g e n e r a t e   i n s i g h t s .  
 
