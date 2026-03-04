# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

### 🔄 Changelog Recente (v1.9.0)
- **Home por Grupo**: Implementada tela de configuração permitindo definir rotas customizadas e reordenar prioridades via Drag-and-Drop.
- **Redirecionamento**: Novo componente `RedirectHome` integrado à rota principal para decisões dinâmicas de landing page.
- **Build**: Correções de tipagem (`noImplicitAny`) para conformidade com build de produção.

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
