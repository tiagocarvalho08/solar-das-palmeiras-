#!/bin/bash

# Script para visualizar logs do servidor EC2 via SSH
# Uso: ./get-remote-logs.sh <ambiente> <caminho_chave_pem> <usuario> <host>

ENVIRONMENT=$1
KEY_PATH=$2
USER=$3
HOST=$4

if [[ -z "$ENVIRONMENT" || -z "$KEY_PATH" || -z "$USER" || -z "$HOST" ]]; then
    echo "Uso: ./get-remote-logs.sh <admin|sandbox> <caminho_chave_pem> <usuario> <host>"
    exit 1
fi

CONTAINER=""
if [ "$ENVIRONMENT" == "admin" ]; then
    CONTAINER="eixo_backend"
elif [ "$ENVIRONMENT" == "sandbox" ]; then
    CONTAINER="sandbox_backend"
else
    echo "Ambiente inválido. Use 'admin' ou 'sandbox'."
    exit 1
fi

echo "==== 📋 Conectando ao host $HOST para ver logs de $CONTAINER ===="
ssh -i "$KEY_PATH" "$USER@$HOST" "docker logs --tail 200 $CONTAINER"
