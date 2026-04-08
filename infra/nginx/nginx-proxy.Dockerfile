FROM nginx:alpine
COPY infra/nginx/nginx-proxy-v2.conf /etc/nginx/conf.d/default.conf
COPY frontend/ssl/nginx-selfsigned.crt /etc/nginx/ssl/nginx-selfsigned.crt
COPY frontend/ssl/nginx-selfsigned.key /etc/nginx/ssl/nginx-selfsigned.key

# Garante o boot local linkando os certificados de domínio para o auto-assinado
RUN mkdir -p /etc/nginx/ssl/admin.eixotech.com.br \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/admin.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/admin.eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/sandbox.eixotech.com.br \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/sandbox.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/sandbox.eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/bravo.eixotech.com.br \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/bravo.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/bravo.eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/eixotech.com.br \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/www.eixotech.com.br \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.crt /etc/nginx/ssl/www.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/nginx-selfsigned.key /etc/nginx/ssl/www.eixotech.com.br/privkey.pem
