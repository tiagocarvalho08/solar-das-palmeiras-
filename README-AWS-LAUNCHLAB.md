# 🚀 Guia de Implantação do Launchlab na AWS (Nova EC2)

Este documento descreve o passo a passo completo para provisionar uma nova instância EC2 na AWS, configurar o repositório `https://github.com/ulissesmc/eixo-launchlab` e ativar a esteira de deploy contínuo (CI/CD) via GitHub Actions.

---

## 📌 Etapa 1: Criar a Instância EC2 no Console AWS

1. Acesse o **AWS Management Console** > **EC2**.
2. Clique em **Launch Instance** (Executar Instância):
   - **Name**: `Launchlab-Production`
   - **AMI**: Ubuntu Server 22.04 LTS ou 24.04 LTS (64-bit x86).
   - **Instance Type**: `t3.small` (mínimo recomendado: 2 vCPU, 2GiB RAM) ou `t3.medium`.
   - **Key Pair**: Selecione um par de chaves SSH existente ou crie um novo (baixe o arquivo `.pem`).
3. **Network Settings (Security Group)**:
   - Crie um novo Security Group com as seguintes regras de entrada (Inbound Rules):
     - **SSH** (`22`): `Meu IP` ou `0.0.0.0/0`.
     - **HTTP** (`80`): `0.0.0.0/0` (IPv4) e `::/0` (IPv6).
     - **HTTPS** (`443`): `0.0.0.0/0` (IPv4) e `::/0` (IPv6).
4. **Storage**: Configure ao menos **20 GB GP3** (SSD).
5. Clique em **Launch Instance**.

---

## 📌 Etapa 2: Provisionar o Servidor (SSH)

1. Conecte-se à nova EC2 via terminal:
   ```bash
   ssh -i /caminho/sua-chave.pem ubuntu@<IP_PUBLICO_EC2>
   ```

2. Baixe e execute o script automatizado de provisionamento:
   ```bash
   curl -fsSL https://raw.githubusercontent.com/ulissesmc/eixo-launchlab/setup/launchlab-init/scripts/setup-ec2-launchlab.sh | bash
   ```
   *(Este script instala Docker, Docker Compose, cria arquivo Swap de 2GB e prepara o diretório `/opt/eixo-launchlab`)*.

---

## 📌 Etapa 3: Configurar GitHub Secrets

Acesse o repositório no GitHub: `https://github.com/ulissesmc/eixo-launchlab/settings/secrets/actions`

Adicione as seguintes **Repository Secrets**:

| Nome da Secret | Descrição / Exemplo |
|---|---|
| `HOST_DNS` | IP público ou hostname DNS da EC2 (ex: `54.123.45.67`) |
| `USERNAME` | Usuário do SSH na EC2 (`ubuntu`) |
| `EC2_SSH_KEY` | Conteúdo completo do arquivo `.pem` da chave SSH |
| `POSTGRES_USER` | Usuário do Banco (padrão: `admin`) |
| `POSTGRES_PASSWORD` | Senha forte do Banco de Dados |
| `JWT_SECRET` | Chave secreta de token JWT da aplicação |
| `ADMIN_EMAIL` | E-mail do usuário administrador inicial |
| `ADMIN_PASSWORD` | Senha inicial do administrador |
| `FRONTEND_URL` | URL final da aplicação (ex: `https://launchlab.eixotech.com.br` ou `http://<IP_EC2>`) |

---

## 📌 Etapa 4: Disparar o Deploy Automático

Qualquer `push` na branch `setup/launchlab-init` ou `main`/`core` ativará o workflow do GitHub Actions (`deploy-launchlab-ec2.yml`), que executará:

1. Clone/pull do código em `/opt/eixo-launchlab`.
2. Criação automática do arquivo `.env` com as Secrets.
3. Build dos containers `launchlab_backend` e `launchlab_frontend`.
4. Subida da stack com Nginx Proxy na porta 80.

---

## 📌 Etapa 5: Configuração de Domínio e SSL (Quando o domínio for definido)

Quando o domínio oficial do Launchlab estiver pronto:

1. No seu provedor DNS (Registro.br, Cloudflare, Route53), crie um registro **Tipo A**:
   - **Nome**: `launchlab` (ou `@`)
   - **Valor**: `<IP_PUBLICO_EC2>`

2. Conecte-se na EC2 e instale o Certbot para SSL gratuito via Let's Encrypt:
   ```bash
   sudo apt-get install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d seu-dominio-launchlab.com
   ```
