param (
    [switch]$AutoBackup = $true,
    [switch]$Recreate = $true,
    [switch]$Force = $false
)

# Garantir que estamos rodando na raiz do repositório Core2
$rootDir = Resolve-Path "$PSScriptRoot/.."
Set-Location $rootDir

# Verificar se o Docker está em execução
& docker ps > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "O serviço Docker não está em execução ou não foi encontrado no PATH."
    exit 1
}

# Garantir que o script de inicializacao de multiplos bancos esteja no formato Unix LF correto
& "$PSScriptRoot/fix-lf.ps1"

Write-Host "===================================================================" -ForegroundColor Red
Write-Host "ATENCAO: OPERACAO CRITICA DE SYSTEM RESET (BANCO DE DADOS LOCAL)" -ForegroundColor Red
Write-Host "===================================================================" -ForegroundColor Red
Write-Host "Esta acao apagara permanentemente todos os volumes de dados locais" -ForegroundColor Gray
Write-Host "dos containers de banco de dados e SFTP (core2)." -ForegroundColor Gray
Write-Host "===================================================================" -ForegroundColor Red

# Confirmar se não estiver usando a flag -Force
if (!$Force) {
    $confirm = Read-Host "Para prosseguir com a destruicao dos dados locais, digite 'CONFIRMAR'"
    if ($confirm -ne "CONFIRMAR") {
        Write-Host "Operacao cancelada pelo usuario." -ForegroundColor Yellow
        exit 0
    }
}

# 1. Realizar backup preventivo se configurado
if ($AutoBackup) {
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $backupName = "backup_preventivo_$timestamp"
    
    Write-Host "Executando backup preventivo de segurança..." -ForegroundColor Yellow
    # Chamando o script de backup na mesma pasta
    & "$PSScriptRoot/backup-db.ps1" -BackupName $backupName
    
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "Ocorreu um problema ao gerar o backup preventivo. O reset continuara."
    }
}

# 2. Parar containers e remover volumes associados ao compose infra
Write-Host "Parando containers e excluindo volumes locais via Docker Compose..." -ForegroundColor Yellow
docker-compose -p core2 -f infra/docker/docker-compose.infra.yml down -v

# 3. Parar containers e remover volumes do compose geral (se aplicável)
docker-compose -p core2 -f infra/docker/docker-compose.yml down -v > $null 2>&1

# 4. Excluir volumes nomeados de forma explícita para garantir limpeza absoluta
Write-Host "Limpando volumes orfaos residuais..." -ForegroundColor Yellow
docker volume rm core2_postgres_data_local -f > $null 2>&1
docker volume rm core2_sftp_data_local -f > $null 2>&1

Write-Host "[OK] Banco de dados local e dados de SFTP destruidos com sucesso!" -ForegroundColor Green

# 5. Reiniciar o ambiente limpo se solicitado
if ($Recreate) {
    Write-Host "Inicializando novos containers vazios de Banco de Dados e SFTP..." -ForegroundColor Yellow
    docker-compose -p core2 -f infra/docker/docker-compose.infra.yml up -d postgres sftp
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Aguardando inicializacao do SFTP para configurar permissoes..." -ForegroundColor Yellow
        Start-Sleep -Seconds 3
        
        $sftpUser = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
        docker exec -u root eixo_sftp chown root:root "/home/$sftpUser" > $null 2>&1
        docker exec -u root eixo_sftp chmod 755 "/home/$sftpUser" > $null 2>&1
        docker exec -u root eixo_sftp chown -R 1001:100 "/home/$sftpUser/upload" "/home/$sftpUser/processed" > $null 2>&1
        
        Write-Host "[OK] Bancos de dados iniciados e recriados do zero (vazios)." -ForegroundColor Green
        Write-Host "Lembre-se de rodar 'npm run migration:run' no backend para estruturar as tabelas." -ForegroundColor Cyan
    } else {
        Write-Error "Erro ao inicializar novos containers limpos."
    }
}

Write-Host "===================================================================" -ForegroundColor Red
Write-Host "System Reset finalizado com sucesso." -ForegroundColor Green
Write-Host "===================================================================" -ForegroundColor Red
