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
)

EMAIL="admin@eixotech.com.br"
NGINX_SSL_DIR="/opt/eixo-core/frontend/ssl"

echo "==== 1. Instalando Certbot ===="
sudo apt-get update -qq
sudo apt-get install -y certbot

echo "==== 2. Parando Nginx temporariamente (libera porta 80 e 443) ===="
docker stop nginx-proxy || true

echo "==== 3. Emitindo certificados ===="
for DOMAIN in "${DOMAINS[@]}"; do
    echo ""
    echo "--- Emitindo certificado para: $DOMAIN ---"
    sudo certbot certonly \
        --standalone \
        --non-interactive \
        --agree-tos \
        --email "$EMAIL" \
        -d "$DOMAIN" \
        && echo "✅ Certificado emitido para $DOMAIN" \
        || echo "⚠️  Falha ao emitir certificado para $DOMAIN (DNS não propagado?)"
done

echo ""
echo "==== 4. Copiando certificados para o volume do Nginx ===="
# O nginx usa /etc/nginx/ssl/ que mapeia para $NGINX_SSL_DIR
# Copiamos os certs do Let's Encrypt diretamente para esse diretório
for DOMAIN in "${DOMAINS[@]}"; do
    CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
    if [ -d "$CERT_DIR" ]; then
        echo "Copiando certs de $DOMAIN..."
        sudo cp "$CERT_DIR/fullchain.pem" "$NGINX_SSL_DIR/nginx-selfsigned.crt" 2>/dev/null || true
        sudo cp "$CERT_DIR/privkey.pem" "$NGINX_SSL_DIR/nginx-selfsigned.key" 2>/dev/null || true
        echo "✅ Certificado de $DOMAIN copiado"
        # Usa o primeiro domínio válido como certificado padrão
        break
    fi
done

echo ""
echo "==== 5. Reiniciando Nginx ===="
docker start nginx-proxy

echo ""
echo "==== 6. Configurando renovação automática ===="
# Cria script de renovação
sudo tee /opt/eixo-core/scripts/renew-certs.sh > /dev/null << 'RENEW_SCRIPT'
#!/bin/bash
# Renova certificados e copia para o volume do nginx
docker stop nginx-proxy || true
certbot renew --quiet
# Copia o certificado mais recente
for DOMAIN in admin.eixotech.com.br sandbox.eixotech.com.br bravo.eixotech.com.br; do
    CERT_DIR="/etc/letsencrypt/live/$DOMAIN"
    if [ -d "$CERT_DIR" ]; then
        cp "$CERT_DIR/fullchain.pem" /opt/eixo-core/frontend/ssl/nginx-selfsigned.crt
        cp "$CERT_DIR/privkey.pem" /opt/eixo-core/frontend/ssl/nginx-selfsigned.key
        break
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
echo "Certificados emitidos em: /etc/letsencrypt/live/<dominio>/"
echo "Certificado ativo copiado para: $NGINX_SSL_DIR/"
echo "Renovação automática: crontab (a cada 12h)"
echo ""
echo "Para verificar: curl -vI https://admin.eixotech.com.br 2>&1 | grep 'subject:'"
