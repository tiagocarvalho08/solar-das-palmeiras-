# Infraestrutura AWS - Eixo Plataforma

Arquivos para provisionamento e configuração do servidor na AWS.

## 1. Criar Instância EC2 (Manual)
Ao lançar a instância na AWS Console:
1.  **OS:** Ubuntu Server 22.04 LTS (x86).
2.  **Instance Type:** `t3.small` (Recomendado) ou `t2.micro` (Mínimo, pode ser lento no build).
3.  **Key Pair:** Crie ou selecione uma chave `.pem` (Salve-a!).
4.  **Network / Security Group:**
    *   Permitir **SSH (22)** (Seu IP).
    *   Permitir **HTTP (80)** (Anywhere).
    *   Permitir **HTTPS (443)** (Anywhere).
5.  **Advanced Details -> User Data:**
    *   Copie e cole o conteúdo de [user_data.sh](./user_data.sh).
    *   Isso instalará o Docker e configurará a memória Swap automaticamente.

## 2. Configurar GitHub Secrets
No repositório do GitHub (Settings -> Secrets and variables -> Actions), adicione:

| Secret | Descrição |
| :--- | :--- |
| `HOST_DNS` | O **Elastic IP** ou DNS público da sua nova instância EC2. |
| `USERNAME` | `ubuntu` |
| `EC2_SSH_KEY` | O conteúdo da sua chave privada `.pem` (incluindo `-----BEGIN RSA PRIVATE KEY-----`). |
| `POSTGRES_USER` | `admin` (ou outro usuário do banco) |
| `POSTGRES_PASSWORD`| `password` (Senha do banco - MUDA ISSO EM PROD!) |

## 3. DNS (Route53 ou Registro.br)
Aponte os seguintes domínios (Tipo A) para o IP da sua EC2:
*   `admin.eixotech.com.br` -> IP da EC2 (Portal Administrativo)
*   `eixotech.com.br` -> IP da EC2 (Landing Page Principal)
*   `www.eixotech.com.br` -> IP da EC2 (Landing Page Principal - Recomendado)
*   `cliente1.eixotech.com.br` -> IP da EC2 (Módulo Específico)
*   `sandbox.eixotech.com.br` -> IP da EC2 (Ambiente de Testes)

## 4. Primeiro Deploy
Ao fazer push na branch `main`, o GitHub Actions vai:
1.  Conectar na EC2.
2.  Clonar o repositório em `/opt/eixo-core`.
3.  Subir o Docker Compose (Core + Nginx Proxy).
