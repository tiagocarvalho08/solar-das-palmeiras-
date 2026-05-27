#!/bin/bash
# ============================================================
# Setup Let's Encrypt (Certbot) Dinâmico
# Executar na EC2: sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh
# ============================================================
set -e

# 0. Carrega variáveis do .env
ENV_FILE="/opt/eixo-core/.env"
if [ -f "$ENV_FILE" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
        # Ignora comentários e linhas vazias
        if [[ ! "$line" =~ ^# && "$line" =~ = ]]; then
            export "$line"
        fi
    done < "$ENV_FILE"
else
    echo "❌ Arquivo .env não encontrado em /opt/eixo-core/"
    exit 1
fi

DOMAINS=("$DOMAIN_ADMIN" "$DOMAIN_SANDBOX" "$DOMAIN_MAIN" "$DOMAIN_WWW")
EMAIL="$ADMIN_EMAIL"
NGINX_SSL_DIR="/opt/eixo-core/frontend/ssl"
WEBROOT_PATH="/var/www/certbot"

echo "==== 1. Instalando Certbot ===="
sudo apt-get update -qq
sudo apt-get install -y certbot

echo "==== 2. Garantindo diretórios de desafio (Webroot) ===="
sudo mkdir -p $WEBROOT_PATH

echo "==== 2.5. Fake SSL para o Nginx não crashar (Problema Tostines) ===="
for DOMAIN in "${DOMAINS[@]}"; do
    if [ -z "$DOMAIN" ]; then continue; fi
    CERT_DEST="$NGINX_SSL_DIR/$DOMAIN"
    if [ ! -f "$CERT_DEST/fullchain.pem" ]; then
        echo "Criando certificado temporário para $DOMAIN..."
        sudo mkdir -p "$CERT_DEST"
        sudo cp "$NGINX_SSL_DIR/nginx-selfsigned.crt" "$CERT_DEST/fullchain.pem"
        sudo cp "$NGINX_SSL_DIR/nginx-selfsigned.key" "$CERT_DEST/privkey.pem"
    fi
done

echo "Iniciando Nginx temporariamente para o Certbot..."
cd /opt/eixo-core && sudo docker compose -f infra/docker/docker-compose.core.yml --env-file .env up -d nginx-proxy
sleep 5

echo "==== 3. Emitindo certificados (Zero Downtime) ===="
for DOMAIN in "${DOMAINS[@]}"; do
    if [ -z "$DOMAIN" ]; then continue; fi
    echo ""
    echo "--- Processando: $DOMAIN ---"
    
    if sudo certbot certificates -d "$DOMAIN" 2>/dev/null | grep -q "VALID: [30-99]"; then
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
for DOMAIN in "${DOMAINS[@]}"; do
    if [ -z "$DOMAIN" ]; then continue; fi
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
cd /opt/eixo-core && sudo docker compose -f infra/docker/docker-compose.core.yml --env-file .env restart nginx-proxy

echo ""
echo "==== 6. Configurando renovação automática ===="
sudo tee /opt/eixo-core/scripts/renew-certs.sh > /dev/null << EOF
#!/bin/bash
# Renova certificados dinamicamente baseados no .env
ENV_FILE="/opt/eixo-core/.env"
if [ -f "\$ENV_FILE" ]; then
    while IFS= read -r line || [ -n "\$line" ]; do
        if [[ ! "\$line" =~ ^# && "\$line" =~ = ]]; then
            export "\$line"
        fi
    done < "\$ENV_FILE"
fi

# Executa a renovacao com o Nginx rodando (necessario para a validacao do desafio webroot na porta 80)
certbot renew --quiet

NGINX_SSL_DIR="/opt/eixo-core/frontend/ssl"
DOMAINS=("\$DOMAIN_ADMIN" "\$DOMAIN_SANDBOX" "\$DOMAIN_MAIN" "\$DOMAIN_WWW")

for DOMAIN in "\${DOMAINS[@]}"; do
    if [ -z "\$DOMAIN" ]; then continue; fi
    CERT_SOURCE="/etc/letsencrypt/live/\$DOMAIN"
    CERT_DEST="\$NGINX_SSL_DIR/\$DOMAIN"
    if [ -d "\$CERT_SOURCE" ]; then
        mkdir -p "\$CERT_DEST"
        cp "\$CERT_SOURCE/fullchain.pem" "\$CERT_DEST/fullchain.pem"
        cp "\$CERT_SOURCE/privkey.pem" "\$CERT_DEST/privkey.pem"
    fi
done

# Recarrega o Nginx para ler os novos certificados com Zero Downtime
docker exec nginx-proxy nginx -s reload || docker restart nginx-proxy
EOF
sudo chmod +x /opt/eixo-core/scripts/renew-certs.sh

# Cron: renova a cada 12h
(crontab -l 2>/dev/null | grep -v renew-certs; echo "0 */12 * * * /opt/eixo-core/scripts/renew-certs.sh >> /var/log/certbot-renew.log 2>&1") | crontab -

echo ""
echo "============================================"
echo "✅ SETUP COMPLETO"
echo "============================================"
echo "Certificados em: $NGINX_SSL_DIR"
echo "Renovação automática configurada no crontab."
echo "============================================"
