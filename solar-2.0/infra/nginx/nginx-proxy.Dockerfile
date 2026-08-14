FROM nginx:alpine

# Instala o envsubst (parte do pacote gettext) para processar templates
RUN apk add --no-cache gettext

# Copia os certificados auto-assinados (para boot local)
COPY frontend/ssl/nginx-selfsigned.crt /etc/nginx/ssl/nginx-selfsigned.crt
COPY frontend/ssl/nginx-selfsigned.key /etc/nginx/ssl/nginx-selfsigned.key

# Copia o template da configuração do Nginx
COPY infra/nginx/nginx-proxy-v2.conf /etc/nginx/conf.d/nginx-proxy.conf.template

# Garante o boot local linkando os certificados de domínio para o auto-assinado
# Os symlinks são criados dinamicamente com base nas variáveis DOMAIN_*
# Em produção, os certificados Let's Encrypt estarão montados via volume e terão prioridade.
CMD ["/bin/sh", "-c", "\
  export DOMAIN_ADMIN=${DOMAIN_ADMIN:-admin.eixo.localhost} && \
  export DOMAIN_SANDBOX=${DOMAIN_SANDBOX:-sandbox.eixo.localhost} && \
  export DOMAIN_MAIN=${DOMAIN_MAIN:-eixo.localhost} && \
  export DOMAIN_WWW=${DOMAIN_WWW:-www.eixo.localhost} && \
  for DOMAIN in $DOMAIN_ADMIN $DOMAIN_SANDBOX $DOMAIN_MAIN $DOMAIN_WWW; do \
    if [ -n \"$DOMAIN\" ] && [ ! -f \"/etc/nginx/ssl/$DOMAIN/fullchain.pem\" ]; then \
      mkdir -p /etc/nginx/ssl/$DOMAIN && \
      ln -sf /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/$DOMAIN/fullchain.pem && \
      ln -sf /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/$DOMAIN/privkey.pem; \
    fi; \
  done && \
  (envsubst '${DOMAIN_ADMIN} ${DOMAIN_SANDBOX} ${DOMAIN_MAIN} ${DOMAIN_WWW}' \
    < /etc/nginx/conf.d/nginx-proxy.conf.template \
    > /etc/nginx/conf.d/default.conf 2>/dev/null || true) && \
  nginx -g 'daemon off;'"]
