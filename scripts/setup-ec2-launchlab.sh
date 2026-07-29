#!/bin/bash

# ==============================================================================
# Script de Provisionamento Inicial para Nova EC2 (Ubuntu 22.04 / 24.04 LTS)
# Cliente: Launchlab
# ==============================================================================

set -e

echo "🚀 Iniciando setup da nova instância EC2 para o Launchlab..."

# 1. Atualizar Pacotes do Sistema
echo "📦 Atualizando pacotes do sistema..."
sudo apt-get update -y
sudo apt-get upgrade -y
sudo apt-get install -y curl git ufw htop ca-certificates gnupg lsb-release

# 2. Configurar SWAP (2GB) para evitar estouro de memória no Docker Build
echo "💾 Configurando arquivo Swap de 2GB..."
if [ ! -f /swapfile ]; then
    sudo fallocate -l 2G /swapfile
    sudo chmod 600 /swapfile
    sudo mkswap /swapfile
    sudo swapon /swapfile
    echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
    echo "✅ Swap de 2GB configurado com sucesso!"
else
    echo "ℹ️ Arquivo Swap já existe."
fi

# 3. Instalar Docker e Docker Compose Plugin
echo "🐳 Instalando Docker..."
if ! command -v docker &> /dev/null; then
    sudo mkdir -p /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    sudo apt-get update -y
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
    sudo usermod -aG docker $USER
    echo "✅ Docker instalado!"
else
    echo "ℹ️ Docker já está instalado."
fi

# 4. Configurar Firewall (UFW)
echo "🛡️ Configurando Firewall (UFW)..."
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# 5. Criar Diretório da Aplicação
echo "📁 Criando diretório da aplicação em /opt/eixo-launchlab..."
sudo mkdir -p /opt/eixo-launchlab
sudo chown -R $USER:$USER /opt/eixo-launchlab

echo ""
echo "🎉 Provisionamento concluído com sucesso!"
echo "👉 Próximos passos:"
echo " 1. Configure as Secrets do GitHub no repositório eixo-launchlab (HOST_DNS, EC2_SSH_KEY, USERNAME, POSTGRES_PASSWORD, etc)."
echo " 2. Realize o push para a branch do repositório para disparar o primeiro deploy via GitHub Actions."
