# Blog Module 📝

Módulo completo para gerenciamento de postagens, notícias e conteúdos, com suporte a áreas públicas e administrativas.

## Funcionalidades
- **Editor Admin**: Página para criação, edição e agendamento de posts.
- **Preview Híbrido**: Permite editar em Markdown ou HTML com visão em tempo real.
- **Lixeira (Soft Delete)**: Exclusão lógica com possibilidade de restauração de conteúdo.
- **Página Pública**: Layout minimalista externo para leitura, otimizado para SEO e performance.
- **Auditoria**: Integrado ao sistema de rastreabilidade do Core.

## Estrutura
- **Backend**: `backend/src/modules/blog`
- **Frontend**: `frontend/src/modules/blog`

## Permissões
- `BLOG_VIEW`: Visualizar lista de posts e editor.
- `BLOG_EDIT`: Capacidade de criar, editar, excluir e restaurar posts.

## Rotas
- **Público**: `/blog` e `/blog/:slug`
- **Admin**: `/admin/blog/*`
