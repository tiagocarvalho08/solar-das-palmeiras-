#!/bin/bash
# scripts/restore-db.sh

BACKUP_NAME=$1
FORCE=false

if [ "$2" = "-f" ] || [ "$2" = "--force" ]; then
    FORCE=true
fi

# Garantir que estamos na raiz do repositório
cd "$(dirname "$0")/.."

# Verificar se o Docker está em execução
if ! docker ps > /dev/null 2>&1; then
    echo "Erro: O serviço Docker não está em execução ou não foi encontrado no PATH."
    exit 1
fi

# Verificar se o container do PostgreSQL está ativo
if ! docker ps --filter "name=eixo_postgres" --filter "status=running" -q > /dev/null 2>&1; then
    echo "Aviso: Container 'eixo_postgres' não está ativo. O banco precisa estar operacional para realizar restaurações."
    exit 1
fi

BACKUPS_ROOT="storage/backups"
if [ ! -d "$BACKUPS_ROOT" ]; then
    echo "Erro: Nenhum backup encontrado. A pasta '$BACKUPS_ROOT' não existe."
    exit 1
fi

SELECTED_BACKUP=$BACKUP_NAME

# Se não foi passado o nome do backup, listar os disponíveis e solicitar interação
if [ -z "$SELECTED_BACKUP" ]; then
    echo "==================================================================="
    echo "BACKUPS LOCAIS DISPONÍVEIS:"
    echo "==================================================================="
    
    # Listar diretórios ordenados por data de modificação (mais recente primeiro)
    DIRS=($(ls -td $BACKUPS_ROOT/*/ 2>/dev/null | mapfile -t && printf '%s\n' "${MAPFILE[@]}"))
    
    # Caso bash não suporte mapfile ou LS retorne vazio:
    if [ ${#DIRS[@]} -eq 0 ]; then
        # fallback simples
        cd "$BACKUPS_ROOT"
        DIRS=(*/)
        cd - > /dev/null
    fi
    
    # Filtrar caminhos vazios ou inválidos
    ACTIVE_DIRS=()
    for d in "${DIRS[@]}"; do
        # limpar barra final e obter basename
        bname=$(basename "$d")
        if [ "$bname" != "*" ] && [ -d "$BACKUPS_ROOT/$bname" ]; then
            ACTIVE_DIRS+=("$bname")
        fi
    done
    
    if [ ${#ACTIVE_DIRS[@]} -eq 0 ]; then
        echo "Nenhum diretório de backup foi encontrado em '$BACKUPS_ROOT'."
        exit 1
    fi
    
    for i in "${!ACTIVE_DIRS[@]}"; do
        dir_name="${ACTIVE_DIRS[$i]}"
        # calcula tamanho aproximado
        size=$(du -sh "$BACKUPS_ROOT/$dir_name" 2>/dev/null | cut -f1)
        echo "[$i] $dir_name ($size)"
    done
    echo "==================================================================="
    
    read -p "Selecione o número do backup que deseja restaurar: " index_input
    
    if [[ "$index_input" =~ ^[0-9]+$ ]] && [ "$index_input" -lt "${#ACTIVE_DIRS[@]}" ]; then
        SELECTED_BACKUP="${ACTIVE_DIRS[$index_input]}"
    else
        echo "Erro: Seleção inválida. Operação cancelada."
        exit 1
    fi
fi

BACKUP_PATH="$BACKUPS_ROOT/$SELECTED_BACKUP"
if [ ! -d "$BACKUP_PATH" ]; then
    echo "Erro: O diretório de backup '$BACKUP_PATH' não existe."
    exit 1
fi

# Listar arquivos dump
DUMP_FILES=($(ls "$BACKUP_PATH"/*.dump 2>/dev/null))
if [ ${#DUMP_FILES[@]} -eq 0 ]; then
    echo "Aviso: Nenhum arquivo de dump (.dump) encontrado em '$BACKUP_PATH'."
    exit 1
fi

echo "==================================================================="
echo "INICIANDO RESTAURAÇÃO DO BACKUP: $SELECTED_BACKUP"
echo "==================================================================="

if [ "$FORCE" = false ]; then
    read -p "AVISO: Os bancos de dados locais atuais serão sobrescritos por este backup. Digite 'CONFIRMAR' para continuar: " confirm
    if [ "$confirm" != "CONFIRMAR" ]; then
        echo "Operação cancelada pelo usuário."
        exit 0
    fi
fi

for file_path in "${DUMP_FILES[@]}"; do
    file_name=$(basename "$file_path")
    db="${file_name%.dump}"
    echo "Restaurando banco: $db..."
    
    TEMP_FILE="/tmp/$db.dump"
    
    # 1. Copiar dump para dentro do container
    docker cp "$file_path" "eixo_postgres:$TEMP_FILE" > /dev/null 2>&1
    
    # 2. Encerrar conexões ativas
    TERMINATE_SQL="SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$db' AND pid <> pg_backend_pid();"
    docker exec -i eixo_postgres psql -U admin -d postgres -c "$TERMINATE_SQL" > /dev/null 2>&1
    
    # 3. Recriar o banco vazio
    docker exec -i eixo_postgres psql -U admin -d postgres -c "DROP DATABASE IF EXISTS $db;" > /dev/null 2>&1
    docker exec -i eixo_postgres psql -U admin -d postgres -c "CREATE DATABASE $db OWNER admin;" > /dev/null 2>&1
    
    # 4. Restaurar usando pg_restore
    docker exec -i eixo_postgres pg_restore -U admin -d "$db" -v "$TEMP_FILE" > /dev/null 2>&1
    
    # 5. Limpar arquivo temporário no container
    docker exec -i eixo_postgres rm -f "$TEMP_FILE" > /dev/null 2>&1
    
    echo "✔ Banco de dados '$db' restaurado!"
done

echo "==================================================================="
echo "Processo de restauração concluído com sucesso."
echo "==================================================================="
