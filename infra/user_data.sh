#!/bin/bash

# ==============================================================================
# EIXO PLATFORM - EC2 SETUP SCRIPT (User Data)
# Installs Docker, Docker Compose, Nginx (optional), Git, and configures Swap.
# ==============================================================================

# Update system
sudo apt-get update
sudo apt-get upgrade -y

# 1. Install Docker & Docker Compose
echo "Installing Docker..."
sudo apt-get install -y ca-certificates curl gnupg lsb-release
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Enable Docker for current user (usually ubuntu)
sudo usermod -aG docker ubuntu

# 2. Configure Swap (Crucial for small instances like t3.small/micro)
# 2GB Swap file
echo "Configuring Swap..."
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 3. Create Project Directories & Permissions
echo "Creating project directories..."
sudo mkdir -p /opt/eixo-core
sudo mkdir -p /opt/eixo-client1
sudo chown -R ubuntu:ubuntu /opt/eixo-core
sudo chown -R ubuntu:ubuntu /opt/eixo-client1

# 4. Install other utils
sudo apt-get install -y git htop

echo "Setup Complete! Ready for GitHub Actions deployment."
