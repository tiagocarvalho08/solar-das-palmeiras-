# 🚀 Guia de Implantação do Launchlab na AWS (Nova EC2)

Este documento descreve o passo a passo completo para provisionar uma nova instância EC2 na AWS, configurar o repositório [`eixo-launchlab`](https://github.com/ulissesmc/eixo-launchlab) e ativar a esteira de deploy contínuo (CI/CD) via [GitHub Actions](https://github.com/ulissesmc/eixo-launchlab/actions).

---

## 🔗 Links Rápidos e Recursos

- 🖥️ **Console AWS EC2**: [AWS EC2 Dashboard](https://console.aws.amazon.com/ec2/v2/home)
- 🔑 **Chaves SSH AWS**: [AWS Key Pairs](https://console.aws.amazon.com/ec2/v2/home#KeyPairs:)
- 🛡️ **Grupos de Segurança**: [AWS Security Groups](https://console.aws.amazon.com/ec2/v2/home#SecurityGroups:)
- 🔐 **GitHub Secrets**: [Configuração de Secrets do Repositório](https://github.com/ulissesmc/eixo-launchlab/settings/secrets/actions)
- ⚡ **Pipelines CI/CD**: [Execuções do GitHub Actions](https://github.com/ulissesmc/eixo-launchlab/actions)
- 📁 **Repositório GitHub**: [ulissesmc/eixo-launchlab](https://github.com/ulissesmc/eixo-launchlab)

---

## 📌 Etapa 1: Criar a Instância EC2 no Console AWS

1. Acesse o [AWS Management Console](https://console.aws.amazon.com/) > [EC2 Dashboard](https://console.aws.amazon.com/ec2/v2/home).
2. Clique em [**Launch Instance** (Executar Instância)](https://console.aws.amazon.com/ec2/v2/home#LaunchInstances:):
   - **Name**: `Launchlab-Production`
   - **AMI**: Ubuntu Server 22.04 LTS ou 24.04 LTS (64-bit x86).
   - **Instance Type**: `t3.small` (mínimo recomendado: 2 vCPU, 2GiB RAM) ou `t3.medium`.
   - **Key Pair**: Selecione um par de chaves SSH em [AWS Key Pairs](https://console.aws.amazon.com/ec2/v2/home#KeyPairs:) ou crie um novo (baixe o arquivo `.pem`).
3. **Network Settings ([Security Groups](https://console.aws.amazon.com/ec2/v2/home#SecurityGroups:))**:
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

   > [!TIP]
   > **No Windows (Erro `UNPROTECTED PRIVATE KEY FILE!`):**
   > Se o SSH falhar informando permissões abertas na chave `.pem`, ajuste as permissões no PowerShell com:
   > ```powershell
   > icacls "C:\Users\uliss\Downloads\launchlab.pem" /inheritance:r /grant:r "$($env:USERNAME):F"
   > ```

2. Execute o comando abaixo no terminal da EC2 para provisionar a instância (Docker, Swap 2GB, Firewall e diretórios):
   ```bash
   sudo apt-get update -y && sudo apt-get upgrade -y
   sudo apt-get install -y curl git ufw htop ca-certificates gnupg lsb-release

   # Configurar SWAP de 2GB
   sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile && echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

   # Instalar Docker
   sudo mkdir -p /etc/apt/keyrings
   curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
   echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
   sudo apt-get update -y && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
   sudo usermod -aG docker $USER

   # Configurar Firewall e Diretório
   sudo ufw allow 22/tcp && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw --force enable
   sudo mkdir -p /opt/eixo-launchlab && sudo chown -R $USER:$USER /opt/eixo-launchlab
   ```

---

## 📌 Etapa 3: Configurar GitHub Secrets

Acesse a página de [GitHub Actions Secrets](https://github.com/ulissesmc/eixo-launchlab/settings/secrets/actions).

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

Qualquer `push` na branch `setup/launchlab-init` ou `main`/`core` ativará o workflow do GitHub Actions ([`deploy-launchlab-ec2.yml`](https://github.com/ulissesmc/eixo-launchlab/blob/setup/launchlab-init/.github/workflows/deploy-launchlab-ec2.yml)), que executará:

1. Clone/pull do código em `/opt/eixo-launchlab`.
2. Criação automática do arquivo `.env` com as Secrets.
3. Build dos containers `launchlab_backend` e `launchlab_frontend`.
4. Subida da stack com Nginx Proxy na porta 80.

Acompanhe as execuções em tempo real na aba [GitHub Actions](https://github.com/ulissesmc/eixo-launchlab/actions).

---

## 📌 Etapa 5: Configuração de Domínio e SSL (Quando o domínio for definido)

Quando o domínio oficial do Launchlab estiver pronto:

1. No seu provedor DNS ([Registro.br](https://registro.br/), [Cloudflare](https://dash.cloudflare.com/), ou [AWS Route 53](https://console.aws.amazon.com/route53/v2/hostedzones)), crie um registro **Tipo A**:
   - **Nome**: `launchlab` (ou `@`)
   - **Valor**: `<IP_PUBLICO_EC2>`

2. Conecte-se na EC2 e instale o [Certbot](https://certbot.eff.org/) para SSL gratuito via [Let's Encrypt](https://letsencrypt.org/):
   ```bash
   sudo apt-get install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d seu-dominio-launchlab.com
   ```
