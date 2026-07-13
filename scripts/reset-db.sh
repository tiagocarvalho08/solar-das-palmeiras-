#!/bin/bash
# scripts/reset-db.sh

AUTO_BACKUP=true
RECREATE=true
FORCE=false

# Tratar parâmetros
while [[ "$#" -gt 0 ]]; do
    case $1 in
        --no-backup) AUTO_BACKUP=false ;;
        --no-recreate) RECREATE=false ;;
        -f|--force) FORCE=true ;;
        *) echo "Parâmetro desconhecido: $1"; exit 1 ;;
    esac
    shift
done

# Garantir que estamos na raiz do repositório
cd "$(dirname "$0")/.."
SCRIPT_DIR="$(dirname "$0")"

# Garantir que o script de inicializacao de multiplos bancos esteja no formato Unix LF correto
if [ -f "$SCRIPT_DIR/init-multiple-dbs.sh" ]; then
    sed -i 's/\r$//' "$SCRIPT_DIR/init-multiple-dbs.sh" 2>/dev/null || (tr -d '\r' < "$SCRIPT_DIR/init-multiple-dbs.sh" > "$SCRIPT_DIR/init-multiple-dbs.sh.tmp" && mv "$SCRIPT_DIR/init-multiple-dbs.sh.tmp" "$SCRIPT_DIR/init-multiple-dbs.sh") 2>/dev/null
fi

# Verificar se o Docker está em execução
if ! docker ps > /dev/null 2>&1; then
    echo "Erro: O serviço Docker não está em execução ou não foi encontrado no PATH."
    exit 1
fi

echo "==================================================================="
echo -e "\e[31mATENÇÃO: OPERAÇÃO CRÍTICA DE SYSTEM RESET (BANCO DE DADOS LOCAL)\e[0m"
echo "==================================================================="
echo "Esta ação apagará permanentemente todos os volumes de dados locais"
echo "dos containers de banco de dados e SFTP (core2)."
echo "==================================================================="

# Confirmar se não estiver usando a flag -f/--force
if [ "$FORCE" = false ]; then
    read -p "Para prosseguir com a destruição dos dados locais, digite 'CONFIRMAR': " confirm
    if [ "$confirm" != "CONFIRMAR" ]; then
        echo "Operação cancelada pelo usuário."
        exit 0
    fi
fi

# 1. Realizar backup preventivo se configurado
if [ "$AUTO_BACKUP" = true ]; then
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    BACKUP_NAME="backup_preventivo_$TIMESTAMP"
    
    echo "Executando backup preventivo de segurança..."
    bash "$SCRIPT_DIR/backup-db.sh" "$BACKUP_NAME"
    
    if [ $? -ne 0 ]; then
        echo "Aviso: Ocorreu um problema ao gerar o backup preventivo. O reset continuará."
    fi
fi

# 2. Parar containers e remover volumes associados ao compose infra
echo "Parando containers e excluindo volumes locais via Docker Compose..."
docker-compose -p core2 -f infra/docker/docker-compose.infra.yml down -v

# 3. Parar containers e remover volumes do compose geral (se aplicável)
docker-compose -p core2 -f infra/docker/docker-compose.yml down -v > /dev/null 2>&1

# 4. Excluir volumes nomeados de forma explícita para garantir limpeza absoluta
echo "Limpando volumes órfãos residuais..."
docker volume rm core2_postgres_data_local -f > /dev/null 2>&1
docker volume rm core2_sftp_data_local -f > /dev/null 2>&1

echo -e "\e[32m✔ Banco de dados local e dados de SFTP destruídos com sucesso!\e[0m"

# 5. Reiniciar o ambiente limpo se solicitado
if [ "$RECREATE" = true ]; then
    echo "Inicializando novos containers vazios de Banco de Dados e SFTP..."
    docker-compose -p core2 -f infra/docker/docker-compose.infra.yml up -d postgres sftp
    
    if [ $? -eq 0 ]; then
        echo "Aguardando inicialização do SFTP para configurar permissões..."
        sleep 3
        
        SFTP_USER=${SFTP_USER:-"client_user"}
        docker exec -u root eixo_sftp chown root:root "/home/$SFTP_USER" > /dev/null 2>&1
        docker exec -u root eixo_sftp chmod 755 "/home/$SFTP_USER" > /dev/null 2>&1
        docker exec -u root eixo_sftp chown -R 1001:100 "/home/$SFTP_USER/upload" "/home/$SFTP_USER/processed" > /dev/null 2>&1
        
        echo -e "\e[32m✔ Bancos de dados iniciados e recriados do zero (vazios).\e[0m"
        echo -e "\e[36mLembre-se de rodar 'npm run migration:run' no backend para estruturar as tabelas.\e[0m"
    else
        echo "Erro ao inicializar novos containers limpos."
        exit 1
    fi
fi

echo "==================================================================="
echo -e "\e[32mSystem Reset finalizado com sucesso.\e[0m"
echo "==================================================================="
