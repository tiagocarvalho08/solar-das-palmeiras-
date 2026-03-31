FROM node:22-alpine

# Instalar dependências necessárias para compilar módulos nativos (como bcrypt)
RUN apk add --no-cache python3 make g++ gcc libgcc libstdc++

WORKDIR /app

COPY backend/package*.json ./

# Instalar dependências
RUN npm install && npm cache clean --force

COPY backend/ .

# Gerar build
RUN npm run build

EXPOSE 3000

# Usamos start:dev no docker-compose para hot-reload em dev,
# mas mantemos start:prod como padrão aqui.
CMD ["npm", "run", "start:prod"]
