FROM nginx:alpine
COPY nginx-proxy-v2.conf /etc/nginx/conf.d/default.conf
COPY frontend/ssl/nginx-selfsigned.crt /etc/nginx/ssl/self.crt
COPY frontend/ssl/nginx-selfsigned.key /etc/nginx/ssl/self.key

# Garante o boot local linkando os certificados de domínio para o auto-assinado
RUN mkdir -p /etc/nginx/ssl/admin.eixotech.com.br \
    && ln -s /etc/nginx/ssl/self.crt /etc/nginx/ssl/admin.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/self.key /etc/nginx/ssl/admin.eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/sandbox.eixotech.com.br \
    && ln -s /etc/nginx/ssl/self.crt /etc/nginx/ssl/sandbox.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/self.key /etc/nginx/ssl/sandbox.eixotech.com.br/privkey.pem \
    && mkdir -p /etc/nginx/ssl/bravo.eixotech.com.br \
    && ln -s /etc/nginx/ssl/self.crt /etc/nginx/ssl/bravo.eixotech.com.br/fullchain.pem \
    && ln -s /etc/nginx/ssl/self.key /etc/nginx/ssl/bravo.eixotech.com.br/privkey.pem
