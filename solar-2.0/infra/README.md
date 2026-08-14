# Infraestrutura AWS - Platform Standalone

Arquivos para provisionamento e configuração do servidor na AWS para ambientes isolados.

## 1. Criar Instância EC2 (Manual)
Ao lançar a instância na AWS Console:
1.  **OS:** Ubuntu Server 22.04 LTS (x86).
2.  **Instance Type:** `t3.small` (Mínimo recomendado para builds Docker).
3.  **Key Pair (Chave de Acesso):** 
    *   Clique em "Create new key pair".
    *   Dê um nome (ex: `bravo-key`).
    *   Selecione o formato **.pem**.
    *   **IMPORTANTE:** Ao clicar em "Create key pair", o navegador baixará automaticamente o arquivo `.pem`. Guarde-o bem, você só consegue baixá-lo uma única vez!
4.  **Network / Security Group:**
    *   Permitir **SSH (22)** (Seu IP).
    *   Permitir **HTTP (80)** (Anywhere).
    *   Permitir **HTTPS (443)** (Anywhere).
5.  **Advanced Details -> User Data:**
    *   Copie e cole o conteúdo de [user_data.sh](./user_data.sh).
    *   Isso instalará o Docker e configurará a memória Swap automaticamente.

## 2. Configurar GitHub Secrets
No repositório do GitHub (Settings -> Secrets and variables -> Actions), adicione as credenciais para o deploy automático:

| Secret | Descrição | Exemplo (Bravo) |
| :--- | :--- | :--- |
| `HOST_DNS` | O **Elastic IP** ou DNS público da instância. | `1.2.3.4` |
| `USERNAME` | Usuário SSH da instância. | `ubuntu` |
| `EC2_SSH_KEY` | Conteúdo da chave privada `.pem`. | `-----BEGIN RSA...` |
| `POSTGRES_USER` | Usuário do banco de dados. | `admin` |
| `POSTGRES_PASSWORD`| Senha do banco (Gere uma forte!). | `********` |
| `DB_NAME` | Nome do banco de dados inicial. | `bravo_db` |
| `FRONTEND_URL` | URL completa do Admin. | `https://admin.sejabravo.com.br` |
| `DOMAIN_ADMIN` | Subdomínio Administrativo. | `admin.sejabravo.com.br` |
| `DOMAIN_SANDBOX` | Subdomínio de Testes. | `sandbox.sejabravo.com.br` |
| `DOMAIN_MAIN` | Domínio Principal. | `sejabravo.com.br` |
| `DOMAIN_WWW` | Redirecionamento WWW. | `www.sejabravo.com.br` |

> [!TIP]
> **Como obter a EC2_SSH_KEY:** Abra o arquivo `.pem` que você baixou da AWS em um editor de texto (Notepad, VS Code), copie **todo** o conteúdo (incluindo as linhas `BEGIN` e `END`) e cole no campo de valor do Secret no GitHub.

## 3. DNS (Route53, Registro.br, Cloudflare)
Aponte os domínios (Tipo A) para o IP da sua EC2. O Nginx Proxy fará o roteamento automático com base nas variáveis configuradas acima:

1.  **Admin**: `admin.seudominio.com` -> IP da EC2.
2.  **Sandbox**: `sandbox.seudominio.com` -> IP da EC2.
3.  **Main**: `seudominio.com` -> IP da EC2 (Portal/Landing Page).
4.  **WWW**: `www.seudominio.com` -> IP da EC2.

## 4. SSL (Let's Encrypt)
A infraestrutura utiliza Nginx com suporte a Let's Encrypt.
1.  O container `nginx-proxy` sobe inicialmente com certificados auto-assinados para garantir o boot.
2.  Após o DNS propagar, execute o script de certificação na EC2:
    ```bash
    sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh
    ```

## 5. Estrutura Docker
- **`infra/docker/docker-compose.infra.yml`**: Nginx Proxy e Postgres (Base).
- **`infra/docker/docker-compose.core.yml`**: Aplicação Standalone (Backend + Frontend).
- **`infra/nginx/`**: Configuração parametrizada do roteador Nginx.
