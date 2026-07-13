#!/bin/bash
# scripts/backup-db.sh

BACKUP_NAME=$1
DATABASE_NAME=$2

# Garantir que estamos na raiz do repositório
cd "$(dirname "$0")/.."

# Verificar se o Docker está em execução
if ! docker ps > /dev/null 2>&1; then
    echo "Erro: O serviço Docker não está em execução ou não foi encontrado no PATH."
    exit 1
fi

# Verificar se o container do PostgreSQL está ativo
if ! docker ps --filter "name=eixo_postgres" --filter "status=running" -q > /dev/null 2>&1; then
    echo "Aviso: Container 'eixo_postgres' não está ativo. O banco precisa estar operacional para realizar backups."
    exit 1
fi

# Definir o nome do diretório e caminho final
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
DIR_NAME=${BACKUP_NAME:-"backup_$TIMESTAMP"}
BACKUP_PATH="storage/backups/$DIR_NAME"

# Criar diretório se não existir
mkdir -p "$BACKUP_PATH"

# Bancos de dados a fazer backup
if [ -n "$DATABASE_NAME" ]; then
    DATABASES=("$DATABASE_NAME")
else
    DATABASES=("platform_db" "sandbox_db" "eixo_db" "bravo_db")
fi

echo "==================================================================="
echo "SQUADFORGE - SISTEMA DE BACKUP DE BANCO DE DADOS LOCAL"
echo "==================================================================="
echo "Destino: $BACKUP_PATH"

for db in "${DATABASES[@]}"; do
    echo "Iniciando backup do banco: $db..."
    
    TEMP_FILE="/tmp/$db.dump"
    OUT_FILE="$BACKUP_PATH/$db.dump"
    
    # 1. Gerar o dump comprimido em formato customizado de forma isolada dentro do container
    docker exec eixo_postgres pg_dump -U admin -d "$db" -F c -b -f "$TEMP_FILE" > /dev/null 2>&1
    
    if [ $? -eq 0 ]; then
        # 2. Copiar o dump gerado do container para a máquina host
        docker cp "eixo_postgres:$TEMP_FILE" "$OUT_FILE" > /dev/null 2>&1
        
        # 3. Remover o dump temporário de dentro do container
        docker exec eixo_postgres rm -f "$TEMP_FILE" > /dev/null 2>&1
        
        if [ -f "$OUT_FILE" ]; then
            FILE_SIZE=$(du -h "$OUT_FILE" | cut -f1)
            echo "✔ Dump de $db gerado com sucesso! ($FILE_SIZE)"
        else
            echo "Erro ao copiar arquivo de dump de $db do container para a máquina host."
        fi
    else
        echo "✖ Falha ao executar pg_dump para '$db'. Certifique-se de que o banco existe."
    fi
done

echo "==================================================================="
echo "Processo de backup finalizado."
echo "==================================================================="
