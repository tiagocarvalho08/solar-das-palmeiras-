FROM nginx:alpine
COPY nginx-proxy-v2.conf /etc/nginx/conf.d/default.conf
COPY frontend/ssl/nginx-selfsigned.crt /etc/nginx/ssl/nginx-selfsigned.crt
COPY frontend/ssl/nginx-selfsigned.key /etc/nginx/ssl/nginx-selfsigned.key
