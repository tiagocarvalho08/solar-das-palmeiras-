# Módulo de Agentes Cognitivos (ai-agents)

Este módulo implementa a orquestração de Agentes Cognitivos de Inteligência Artificial baseados em processos sequenciais, com gatekeeper de aprovação humana e integração com Google Drive e gateway MCP para chamadas seguras de ferramentas.

---

## 🚀 Guia de Configuração do Google Drive e Conta de Serviço

Para utilizar a integração com o Google Drive para leitura e gravação de arquivos gerados pelos agentes cognitivos, siga as orientações abaixo:

### Passo 1: Criar Projeto e Ativar a API no Google Cloud
1. Acesse o **Google Cloud Console**: [console.cloud.google.com](https://console.cloud.google.com).
2. Crie um novo projeto (ou selecione um projeto existente).
3. No menu lateral, acesse **APIs & Services** > **Library**.
4. Busque por **"Google Drive API"** e clique no botão **Enable (Ativar)**.

### Passo 2: Criar Conta de Serviço (Service Account)
1. No menu lateral esquerdo, acesse **IAM & Admin** > **Service Accounts**.
2. Clique no botão **Create Service Account** (Criar Conta de Serviço) na parte superior.
3. Preencha as informações básicas (Nome, ID da conta de serviço e descrição) e clique em **Create and Continue** (Criar e Continuar).
4. *(Opcional)* Não é necessário selecionar papéis (Roles) específicos no nível do projeto. Clique em **Continue** e depois em **Done** (Concluir).

### Passo 3: Gerar e Baixar a Chave JSON de Credenciais
1. Na lista de contas de serviço, clique sobre o endereço de e-mail da conta de serviço que você acabou de criar.
2. Acesse a aba **Keys** (Chaves) na parte superior.
3. Clique em **Add Key** > **Create new key** (Adicionar Chave > Criar nova chave).
4. Selecione a opção **JSON** e clique no botão **Create** (Criar).
5. O arquivo `.json` contendo a chave privada da sua conta de serviço será baixado automaticamente para a sua máquina. **Mantenha este arquivo seguro e privado.**

### Passo 4: Cadastrar as Credenciais no Sistema
1. Abra o arquivo JSON de credenciais baixado em qualquer editor de texto.
2. Copie o conteúdo completo do JSON.
3. Na plataforma, acesse o módulo de **Configurações** (módulo `ai_agents`).
4. Localize o campo correspondente à configuração **Credenciais do Google Drive** (`google_drive_credentials`) e cole o JSON completo neste campo.

### Passo 5: Criar e Obter o ID da Pasta do Google Drive
1. Acesse o seu Google Drive pessoal ou corporativo e crie uma pasta dedicada onde os agentes salvarão os arquivos (ex: `AI Agents Docs`).
2. Abra a pasta no navegador.
3. Copie o ID da pasta diretamente da URL na barra de endereços do seu navegador.
   * *Exemplo de URL:* `https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ2026`
   * *O ID da pasta correspondente é:* `1aBcDeFgHiJkLmNoPqRsTuVwXyZ2026`
4. Na plataforma, acesse o módulo de **Configurações** (módulo `ai_agents`).
5. Localize o campo correspondente à configuração **ID da Pasta do Google Drive** (`google_drive_folder_id`) e cole o ID copiado.

### Passo 6: Compartilhar a Pasta com a Conta de Serviço (Crucial!)
1. Abra o arquivo JSON baixado no Passo 3 e identifique o campo `"client_email"` (exemplo: `seu-email-da-conta-de-servico@nome-do-projeto.iam.gserviceaccount.com`).
2. No seu Google Drive, clique com o botão direito na pasta que você criou e selecione **Share** (Compartilhar).
3. Adicione o e-mail da conta de serviço copiado e certifique-se de atribuir a ela a permissão de **Editor**.
4. Desmarque "Enviar notificação por e-mail" (pois a conta de serviço não lê e-mails) e clique em **Share** (Compartilhar).

---

## 🔌 Mapeamento e Versionamento das APIs

O sistema utiliza o versionamento de URI padrão do NestJS configurado globalmente para a versão **1** (`v1`) sob o prefixo `/api`. 

> [!IMPORTANT]
> Ao criar ou modificar controllers neste módulo, declare o decorator de controle **sem** prefixar `v1/` manualmente (use `@Controller("ai-agents")` em vez de `@Controller("v1/ai-agents")`). O NestJS injetará automaticamente a versão configurada por URI, garantindo que a URL seja mapeada corretamente como `/api/v1/ai-agents/...` e evitando rotas duplicadas (como `/api/v1/v1/ai-agents`).

## 🛠️ Tecnologias e Dependências

* **Backend**: NestJS, TypeORM, Postgres, googleapis, openai, mcp-sdk
* **Frontend**: React (Vite), i18next, Lucide React, CSS customizado de alta fidelidade
* **Dependências de Módulos**: Módulo `configuration` (configurações gerais), Módulo `audit` (registro de auditoria em banco)
