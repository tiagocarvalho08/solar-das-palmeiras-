# 📦 Guia: Criando um Novo Cliente

Este guia descreve o passo a passo para adicionar um novo cliente à plataforma, utilizando a arquitetura de **overlay via Docker**.

> Substitua `<cliente>` pelo nome do novo cliente (ex: `mentoria`, `acme`, `delta`).

---

## Pré-requisito

Criar uma branch dedicada a partir do `sandbox` (ou da branch base do projeto):

```bash
git checkout sandbox && git pull origin sandbox
git checkout -b client-<cliente>
```

---

## Passo 1 — Criar os Módulos em `\client\`

```
client/
├── backend/modules/
│   └── <modulo>/                    # ex: sessions/, coaching/
│       ├── <modulo>.module.ts       # NestJS Module
│       ├── <modulo>.entity.ts       # TypeORM Entity
│       ├── <modulo>.service.ts
│       ├── <modulo>.controller.ts
│       ├── dto/
│       ├── entities/
│       ├── migrations/
│       ├── jobs/                    # (opcional) Background jobs
│       └── module.json              # Manifesto de descoberta dinâmica
└── frontend/modules/
    └── <modulo>/
        ├── <Modulo>Module.tsx       # Componente raiz com <Routes> interno
        ├── api/                     # Hooks/chamadas à API
        ├── ui/                      # Componentes visuais
        └── i18n/
            └── locales.ts           # Traduções pt/en
```

### `module.json` (obrigatório)

```json
{
  "key": "<modulo>",
  "name": "Nome do Módulo",
  "description": "Descrição breve",
  "icon": "IconName",
  "route": "/<modulo>"
}
```

> [!IMPORTANT]
> Os imports relativos nos módulos de cliente devem usar a profundidade de `src/modules/client/<modulo>/` como referência.
> Exemplo: `import { AuditModule } from '../../audit/audit.module'` (sobe 2 níveis para `src/modules/`).

---

## Passo 2 — Registrar no Core (3 arquivos)

### 2.1 Backend: `backend/src/modules/client-registry.ts`

```typescript
import { <Modulo>Module } from './client/<modulo>/<modulo>.module';
import { <Entidade> } from './client/<modulo>/<modulo>.entity';

export const CLIENT_MODULES = [
    <Modulo>Module,
];

export const CLIENT_ENTITIES = [
    <Entidade>,
];
```

### 2.2 Frontend: `frontend/src/modules/ClientRoutes.tsx`

```tsx
import { Route } from 'react-router-dom';
import { <Modulo>Module } from './client/<modulo>/<Modulo>Module';

export const clientRoutes = (
    <>
        <Route path="<modulo>/*" element={<<Modulo>Module />} />
    </>
);
```

### 2.3 Frontend: `frontend/src/core/i18n/config.ts`

```typescript
import { <modulo>En, <modulo>Pt } from '../../modules/client/<modulo>/i18n/locales';

// Adicionar nos resources:
// en: { ..., <modulo>: <modulo>En }
// pt: { ..., <modulo>: <modulo>Pt }
```

---

## Passo 3 — Docker Compose do Cliente

Criar `infra/docker/docker-compose.<cliente>.yml`:

```yaml
version: '3.8'

services:
  <cliente>_backend:
    build:
      context: ../../
      dockerfile: infra/docker/backend.Dockerfile.prod
    container_name: <cliente>_backend
    environment:
      NODE_ENV: production
      DB_HOST: eixo_postgres
      DB_PORT: 5432
      DB_USER: ${DB_USER:-admin}
      DB_PASSWORD: ${DB_PASSWORD:-password}
      DB_NAME: ${DB_NAME:-<cliente>_db}
      JWT_SECRET: ${JWT_SECRET:-super-secret}
      FRONTEND_URL: https://<cliente>.eixotech.com.br
      BACKEND_INTERNAL_URL: http://localhost:3000
      PORT: 3000
      STORAGE_PATH: /app/storage
    volumes:
      - drive_data:/app/storage
    networks:
      - eixo-gateway
    command: sh -c "node scripts/start.js && node dist/main"

  <cliente>_frontend:
    build:
      context: ../../
      dockerfile: infra/docker/frontend.Dockerfile.prod
      args:
        VITE_API_URL: /api
    container_name: <cliente>_frontend
    networks:
      - eixo-gateway

networks:
  eixo-gateway:
    name: eixo-gateway
    external: true

volumes:
  drive_data:
```

---

## Passo 4 — Nginx Proxy

Adicionar bloco em `infra/nginx/nginx-proxy-v2.conf`:

```nginx
# ============================================
# <CLIENTE> - HTTPS (<cliente>.eixotech.com.br)
# ============================================
server {
    listen 443 ssl;
    server_name <cliente>.eixo.localhost <cliente>.eixotech.com.br;

    ssl_certificate /etc/nginx/ssl/<cliente>.eixotech.com.br/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/<cliente>.eixotech.com.br/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location /api/ {
        set $backend_<cliente> "http://<cliente>_backend:3000";
        proxy_pass $backend_<cliente>;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_read_timeout 300;
        proxy_connect_timeout 300;
        proxy_send_timeout 300;
    }

    location /docs {
        set $backend_<cliente>_docs "http://<cliente>_backend:3000";
        proxy_pass $backend_<cliente>_docs;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }

    location / {
        set $frontend_<cliente> "http://<cliente>_frontend:80";
        proxy_pass $frontend_<cliente>;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}
```

---

## Passo 5 — Script de Deploy Local

### 5.1 `scripts/update_docker.ps1`

Adicionar a nova opção no menu e no switch:

```powershell
# No menu:
Write-Host "<N> - <Cliente>"

# No switch:
<N> {
    Write-Host ">>> Atualizando ambiente <CLIENTE>..." -ForegroundColor Yellow
    $ComposeFiles += @("-f", "infra/docker/docker-compose.<cliente>.yml")
}
```

Adicionar no mapa de bancos:

```powershell
$DbMap = @{ 1 = "eixo_db"; 2 = "sandbox_db"; 3 = "bravo_db"; <N> = "<cliente>_db" }
```

### 5.2 DNS Local (Windows)

Editar `C:\Windows\System32\drivers\etc\hosts`:

```
127.0.0.1 <cliente>.eixo.localhost
```

---

## Passo 6 — CI/CD (GitHub Actions)

Criar `.github/workflows/deploy-<cliente>.yml` copiando de `deploy-bravo.yml` e trocando:

| De | Para |
|:--|:--|
| `client-bravo` | `client-<cliente>` |
| `bravo_backend`/`bravo_frontend` | `<cliente>_backend`/`<cliente>_frontend` |
| `bravo_db` | `<cliente>_db` |
| `/opt/eixo-bravo` | `/opt/eixo-<cliente>` |
| `bravo.eixotech.com.br` | `<cliente>.eixotech.com.br` |

---

## Checklist Resumido

| # | Tarefa | Arquivo(s) |
|:-:|:--|:--|
| 1 | Criar módulos backend + frontend | `client/backend/modules/`, `client/frontend/modules/` |
| 2 | Registrar no client-registry | `backend/src/modules/client-registry.ts` |
| 3 | Registrar rotas | `frontend/src/modules/ClientRoutes.tsx` |
| 4 | Registrar i18n | `frontend/src/core/i18n/config.ts` |
| 5 | Criar Docker Compose | `infra/docker/docker-compose.<cliente>.yml` |
| 6 | Configurar Nginx Proxy | `infra/nginx/nginx-proxy-v2.conf` |
| 7 | Atualizar script local | `scripts/update_docker.ps1` |
| 8 | Configurar DNS local | `C:\Windows\...\hosts` |
| 9 | Criar workflow CI/CD | `.github/workflows/deploy-<cliente>.yml` |
| 10 | Testar build | `.\scripts\update_docker.ps1 <N>` |
