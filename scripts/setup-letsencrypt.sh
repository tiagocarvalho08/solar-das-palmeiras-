#!/bin/bash
# ============================================================
# Setup Let's Encrypt (Certbot) para os subdomínios da Eixo
# Executar na EC2: sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh
# ============================================================
set -e

DOMAINS=(
    "admin.eixotech.com.br"
    "sandbox.eixotech.com.br"
    "bravo.eixotech.com.br"
    "eixotech.com.br"
    "www.eixotech.com.br"
)

EMAIL="admin@eixotech.com.br"
NGINX_SSL_DIR="/opt/eixo-core/frontend/ssl"
WEBROOT_PATH="/var/www/certbot"

echo "==== 1. Instalando Certbot ===="
sudo apt-get update -qq
sudo apt-get install -y certbot

echo "==== 2. Garantindo diretórios de desafio (Webroot) ===="
sudo mkdir -p $WEBROOT_PATH

echo "==== 3. Emitindo certificados (Zero Downtime) ===="
for DOMAIN in "${DOMAINS[@]}"; do
    echo ""
    echo "--- Processando: $DOMAIN ---"
    
    # Verifica se já existe um certificado válido por pelo menos 30 dias
    if sudo certbot certificates -d "$DOMAIN" | grep -q "VALID: [30-99]"; then
        echo "✅ Certificado para $DOMAIN ainda é válido. Pulando emissão."
    else
        echo "Obtendo/Renovando certificado para $DOMAIN..."
        sudo certbot certonly \
            --webroot \
            --webroot-path="$WEBROOT_PATH" \
            --non-interactive \
            --agree-tos \
            --email "$EMAIL" \
            -d "$DOMAIN" \
            && echo "✅ Certificado emitido para $DOMAIN" \
            || echo "⚠️  Falha ao emitir certificado para $DOMAIN (DNS propagado?)"
    fi
done

echo ""
echo "==== 4. Organizando certificados para o volume do Nginx ===="
# Criamos uma pasta para cada domínio dentro de $NGINX_SSL_DIR
for DOMAIN in "${DOMAINS[@]}"; do
    CERT_SOURCE="/etc/letsencrypt/live/$DOMAIN"
    CERT_DEST="$NGINX_SSL_DIR/$DOMAIN"
    
    if [ -d "$CERT_SOURCE" ]; then
        echo "Configurando certs de $DOMAIN..."
        sudo mkdir -p "$CERT_DEST"
        sudo cp "$CERT_SOURCE/fullchain.pem" "$CERT_DEST/fullchain.pem"
        sudo cp "$CERT_SOURCE/privkey.pem" "$CERT_DEST/privkey.pem"
        echo "✅ Certificado de $DOMAIN organizado em $CERT_DEST"
    fi
done

echo ""
echo "==== 5. Reiniciando Nginx ===="
# Sobe o container via compose para garantir volumes e configs novas
cd /opt/eixo-core && sudo docker compose -f infra/docker/docker-compose.core.yml up -d nginx-proxy

echo ""
echo "==== 6. Configurando renovação automática ===="
# Cria script de renovação atualizado
sudo tee /opt/eixo-core/scripts/renew-certs.sh > /dev/null << 'RENEW_SCRIPT'
#!/bin/bash
# Renova certificados e organiza para o volume do nginx
docker stop nginx-proxy || true
certbot renew --quiet

NGINX_SSL_DIR="/opt/eixo-core/frontend/ssl"
DOMAINS=("admin.eixotech.com.br" "sandbox.eixotech.com.br" "bravo.eixotech.com.br" "eixotech.com.br" "www.eixotech.com.br")

for DOMAIN in "${DOMAINS[@]}"; do
    CERT_SOURCE="/etc/letsencrypt/live/$DOMAIN"
    CERT_DEST="$NGINX_SSL_DIR/$DOMAIN"
    if [ -d "$CERT_SOURCE" ]; then
        mkdir -p "$CERT_DEST"
        cp "$CERT_SOURCE/fullchain.pem" "$CERT_DEST/fullchain.pem"
        cp "$CERT_SOURCE/privkey.pem" "$CERT_DEST/privkey.pem"
    fi
done

docker start nginx-proxy
RENEW_SCRIPT
sudo chmod +x /opt/eixo-core/scripts/renew-certs.sh

# Cron: renova a cada 12h
(crontab -l 2>/dev/null | grep -v renew-certs; echo "0 */12 * * * /opt/eixo-core/scripts/renew-certs.sh >> /var/log/certbot-renew.log 2>&1") | crontab -

echo ""
echo "============================================"
echo "✅ SETUP COMPLETO"
echo "============================================"
echo ""
echo "Certificados organizados em: $NGINX_SSL_DIR/<dominio>/"
echo "Renovação automática: crontab (a cada 12h)"
echo ""
echo "Para verificar: curl -vI https://admin.eixotech.com.br 2>&1 | grep 'subject:'"
