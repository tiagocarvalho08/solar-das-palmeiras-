# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

### 🔄 Changelog Recente (2026-07-20)
* **Módulo Nutep (v1.0.0):**
  * Integração da interface de OCR inteligente com o backend para extração automática de exames.
  * Tela de revisão de resultados da IA para edição e validação de resultados de exames antes da importação definitiva.
* **Módulo Dumont (v2.3.0):**
  * Implementada a persistência e restauração automática do ID da última conta ativa selecionada no `localStorage` ao transitar ou carregar as telas `DumontHomePage`, `DumontStatementPage` e `DumontPage`.
  * Integrada a renderização das novas Badges de status do extrato (`Entregue` - success, `Aguardando aprovação` - warning, `Em andamento` - info, `Backlog` - neutral, `Não Entregue` - error) em `DumontStatementPage` e atualização do select de criação/edição.

### 🔄 Changelog Recente (2026-07-13)
* **Documentação de Governança de Banco Local (v1.4.0):**
  * Registrada a documentação e manual operacional para testes de implantação e reset de banco de dados local via CLI.
* **Customização de Topbar (v1.0.0):**
  * Incluído ColorPicker para a propriedade `topbarColor` na tela de Customização (`SettingsPage.tsx`).
  * Atualizado o `ThemeContext` para ler e injetar `--topbar-color` no CSS dinamicamente.
  * Modificado o componente `TopBar` para consumir `--topbar-color` como background.
* **Ajustes de Design e Assets:**
  * Removido overlay escurecido na tela de login `LoginPageV2` para melhorar legibilidade.
  * Atualização dos assets de identidade visual (`logo.png`, `logo3.png` e imagens de fundo em `frontend/public/mitfokus`).

### 🔄 Changelog Recente (2026-06-26)
* **Dumont AI (v2.2.0):** Atualização das diretrizes e estrutura do prompt de refinamento do Dumont (`V1.3.0`) no frontend de suporte à IA, estabelecendo a saída de múltiplas HUs expandidas individualmente, com tabelas de créditos por HU e tabela consolidada final, além de seções de fatiamento dedicadas para HUs que excedam 20 créditos.

### 🔄 Changelog Recente (2026-06-25)
* **FLV (v1.0.0):** Incluída interface do módulo FLV com dashboard de coordenação, pedido do gestor de loja, checkout por fornecedor, portal de fornecedor, CRUDs operacionais e fluxos de importação/exportação JSON. A tela de loja agora exibe histórico de consumo, manutenção de estoque atual com import/export/modelo e relatório CSV, além de recálculo de sugestões. A visão do gestor exibe projeção de estoque com compras confirmadas futuras no gráfico.

### 🔄 Changelog Recente (2026-06-24)
* **Gestão de Execuções e Recuperação de Quedas (AI Agents) (v1.1.0):** Atualizado o painel [ProcessDetailPage.tsx](file:///c:/Ulisses/antigravity/Core2/frontend/src/modules/ai-agents/pages/ProcessDetailPage.tsx) para suportar a sincronização dinâmica do fluxo selecionado com a timeline da esquerda (corrigindo bug de visualização de timeline estática). Adicionados botões dedicados de controle no card de cada execução: "Logs" (abre logs detalhados), "Retomar" (disponível para execuções que falharam, para reprocessamento a partir da etapa atual) e "Cancelar" (permite interrupção limpa de execuções rodando/pausadas). Destaque visual da linha ativa implementado em consonância com as variáveis de cores do Design System.

### 🔄 Changelog Recente (2026-06-19)
* **Visualização no Drive (Melhoria de UI/UX):** Refinamos a visualização (Preview) de arquivos do Drive no [DriveListPage.tsx](file:///c:/Ulisses/antigravity/Core2/frontend/src/modules/drive/ui/DriveListPage.tsx). Arquivos sem suporte nativo a preview em tela (como HTML) agora exibem uma instrução clara e traduzida via `i18next` ("Não é possível visualizar este tipo de arquivo"), eliminando a mensagem genérica "Nenhum dado encontrado".

### 🔄 Changelog Recente (2026-06-11)
* **Email (v2.0.0):** Migração completa para a API do Resend, com suporte a tratamento de Webhooks (Svix) para bloqueio automático de envios rejeitados (bounced/complained). Implementado processamento ativo de cotas (diárias, por minuto e nova cota mensal configurável) garantindo que e-mails que excedam o limite fiquem represados com status `WAITING` e sejam reenfileirados automaticamente.

### 🔄 Changelog Recente (2026-06-02)
* **AI Assessment (v2.2.1):** Desmembramento da permissão corporativa em `executive_view` (visualização) e `executive_admin` (operações críticas como exclusão e reprocessamento), incluindo correções no manifesto `module.json` para descoberta automática de permissões.

### 🔄 Changelog Recente (2026-06-01)
* **Gestão de Menus por Perfil de Acesso (v1.0.0):** Implementada a interface de edição e ordenação de itens de menu via Drag & Drop (`@hello-pangea/dnd`) na página de grupos de permissões (`PermissionGroupsPage.tsx`). Sidebar dinâmica adaptada para consumir dinamicamente a rota consolidada `/api/v1/menu/my-menu` sob autenticação, com tratamento automático de fallbacks.
* **Ajuste de Usabilidade Dumont & TopBar:** Combo box de seleção de contas no extrato Dumont redimensionada (com `w-80 flex-shrink-0`) para evitar sobreposições e estrangulamento. Barra de pesquisa da `TopBar.tsx` agora é renderizada sob demanda apenas se o usuário tiver a permissão `search_view`.
* **AI Assessment (v2.2.0):** Inclusão de Toggle Switch corporativo nas Preferências Globais do Dashboard na tela de Administração de AI Assessment, permitindo ativar e desativar em tempo real a exibição da Maturidade em IA no Dashboard Executivo. Layout adaptado dinamicamente para expansão inteligente da Matriz de Priorização em largura completa (`col-span-12`). Remoção completa de cliques e cursores ponteiros nos KPIs de "Áreas" e "Quick Wins" tornando-os cards de exibição pura de dados.

### 🔄 Changelog Recente (2026-05-27)
* **AI Assessment:** Inclusão de botões rápidos para deleção de entrevistas e reenvio de convite com ícones na tela de dashboard administrativo.
* **AI Assessment:** Criação do modal bloqueante com contagem regressiva de segurança para exclusão permanente de participante.
* **AI Assessment Admin:** Nova tela isolada com glassmorphism para exportação do backup completo de conversas em `.md`.

### 🔄 Changelog Recente (2026-05-14)
* **AI Assessment:** Implementada personalização de contexto no chat de entrevista. O assistente agora saúda o usuário pelo nome e demonstra conhecimento prévio de seu cargo e área, proporcionando uma experiência de discovery mais profissional e fluida.

### 🔄 Changelog Recente (2026-05-11)
* **AI Assessment UI:** Lançamento do Dashboard de Insights Operacionais com layout imersivo (menu-free). Implementada interface premium com glassmorphism para visualização de indicadores (Sobrecarga, Retrabalho, Dependência e Maturidade IA) e matriz de projetos prioritários extraídos semânticamente.

### 🔄 Changelog Recente (2026-04-28)
* **Core (Módulo de E-mail):** Adicionadas chaves de tradução no frontend (`pt`/`en`) para as novas configurações de Throttling (limites diários e minutos).

### 🔄 Changelog Recente (2026-04-13)
* **Blog:** Atualizada barra de compartilhamento com ícones oficiais (WhatsApp) e comportamento de navegação scroll-to-top.
* **Portal:** Componente FAQ agora suporta links de ajuda customizados no rodapé, permitindo redirecionar usuários para atendimento.

### 🔄 Changelog Recente (2026-04-02)
* **Portal CMS (v1.2.1):** Melhoria no alinhamento centralizado para componente Stats, lógica condicional de faturamento (Mensal/Anual) no componente Pricing e correção técnica de herança de cor/estilo no componente Menu através do `RenderHtml`.

### 🔄 Changelog Recente (2026-04-08)
* **Infra:** Suporte a roteamento transparente e oculto via domínio de Landing Page (`www.eixotech.com.br`).

### 🔄 Changelog Recente (2026-03-26)
* **Campanhas (Cliente Bravo):** Novo layout imersivo para tela de Ranking com imagem fullscreen, botão flutuante para exportação de imagem nativa, e regra de meta dinâmica (Meta - GAP).

### 🔄 Changelog Recente (2026-03-14)
* **Infra:** Suporte a certificados SSL específicos por domínio no build do proxy e links simbólicos para desenvolvimento local.

### 🔄 Changelog Recente (2026-03-12)
* **Portal:** Novo Menu Mobile (Drawer) com submenus expansíveis e ajuste de responsividade no componente Stats.
* **Drive:** Implementação de Modal de Edição, coluna de audit/usuário no histórico e links de visualização inline.
* **Portal:** Novo controle de opacidade no componente Hero e renderização automática de campos Boolean e Slider no PageEditor.

### 🔄 Changelog Recente (2026-03-09)
* Correção de fluxo: Garantia visual de que observações de erro de importação são removidas após a confirmação bem sucedida do participante.

### 🔄 Changelog Recente (2026-03-06)
* Monitoramento de `Background Jobs` no Frontend (React nativo - Fetch puro sem react-query).

### 🔄 Changelog Recente (v1.9.0)
- **Arquitetura Modular**: Implementada separação de módulos por cliente em `/modules/client`.
- **Roteamento**: Centralização de rotas de cliente no novo componente `ClientRoutes.tsx` para melhor organização e escalabilidade.
- **Refatoração**: Movimentação do módulo `campaigns` para a estrutura de cliente.

### 🔄 Changelog Recente (v1.8.0)
- **Login**: Novo fluxo de troca de senha forçada integrado ao processo de autenticação.
- **Usuários**: Simplificação do formulário com remoção de campos de privacidade obsoletos.

### 🔄 Changelog Recente (v1.7.0)
- **Campanhas - UI/UX**: Reestruturação da barra de ações do formulário de campanha com foco em "Ranking" e "Participantes".
- **Monitoramento**: Integração direta do fluxo de importação na tela de monitoramento de participantes, reduzindo a complexidade de navegação.

### 🔄 Changelog Recente (v1.6.0)
- **Campanhas**: Criada nova página "Vitrine de Campanhas" listando o status, informações temporais de abertura e métricas de desempenho dos participantes e progressão de meta geral de forma unificada (`CampaignVitrinePage`).

### 🔄 Changelog Recente (v1.5.1)
- **Kanban IA**: Agora exibe texto explicativo completo e blocos de código JSON no chat do cartão.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## 🎨 Design System & UI

O projeto utiliza um Design System corporativo maduro localizado em `src/core/ui`.

### Componentes e Governança
- **Internacionalização (i18n)**: Todos os componentes (ex: `DataTable`, `DatePicker`) utilizam `i18next` para chaves de interface.
- **Tematização Dinâmica**: Integrado ao context de temas, permitindo customização via variáveis CSS (`:root`) controladas pelo módulo de *Customization* do backend.
- **Padrões de UI**: Componentes complexos suportam acessibilidade e navegação otimizada (ex: dropdowns de navegação no `DatePicker`).
You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## [client-bravo-campanha-import] Refatoração da Importação de Participantes
- **Backend:** Implementada ordenação topológica (resolução de hierarquia raiz->folha antes da inserção).
- **Backend:** Sobrescrita pontual de informações do usuário no cadastro existente (atualizando fullName, telefone, email, etc).
- **Backend:** Correção de parentId ao vincular chefias. Usuários com cargo de liderança geram unidades de times que os abrigam e são aninhados adequadamente.
- **Backend:** Throttle e backoff exponencial inseridos no handler antispam (SendCampaignImportEmailsHandler) para evitar bloqueios do Google Workspace.
- **Frontend:** Parametrização em GoalImportModal max='9999' para datas. Inserção de seleção de Grupo de Permissão base no modal importador.


 # #   [ v 1 . 2 . 0 ]   A I   A s s e s s m e n t   I m p o r t / E x p o r t 
 -   R e f a c t o r e d   A i A s s e s s m e n t A d m i n   c o m p o n e n t   t o   s u p p o r t   J S O N   i m p o r t   d r a g - a n d - d r o p . 
 -   A d d e d   P D F ,   M D   a n d   J S O N   e x p o r t   a c t i o n s . 
 -   U p d a t e d   a i A s s e s s m e n t A p i   w i t h   n e w   a d m i n   e n d p o i n t s .  
 
