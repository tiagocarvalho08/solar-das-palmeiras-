param (
    [string]$BackupName,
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

# Verificar se o container do PostgreSQL está ativo
$pgContainer = docker ps --filter "name=eixo_postgres" --filter "status=running" -q
if (!$pgContainer) {
    Write-Warning "Container 'eixo_postgres' não está ativo. O banco precisa estar operacional para realizar restaurações."
    exit 1
}

# Caminho dos backups
$backupsRoot = "storage/backups"
if (!(Test-Path $backupsRoot)) {
    Write-Warning "Nenhum backup encontrado. A pasta '$backupsRoot' não existe."
    exit 1
}

$selectedBackup = $BackupName

# Se não foi passado o nome do backup, listar os disponíveis e solicitar interação
if ([string]::IsNullOrEmpty($selectedBackup)) {
    $directories = Get-ChildItem -Path $backupsRoot -Directory | Sort-Object LastWriteTime -Descending
    if ($directories.Count -eq 0) {
        Write-Warning "Nenhum diretório de backup foi encontrado em '$backupsRoot'."
        exit 1
    }
    
    Write-Host "===================================================================" -ForegroundColor Cyan
    Write-Host "BACKUPS LOCAIS DISPONÍVEIS:" -ForegroundColor Cyan
    Write-Host "===================================================================" -ForegroundColor Cyan
    for ($i = 0; $i -lt $directories.Count; $i++) {
        $dir = $directories[$i]
        $size = (Get-ChildItem $dir.FullName -Filter *.dump | Measure-Object -Property Length -Sum).Sum / 1MB
        $infoMsg = "[{0}] {1} - Modificado em: {2} ({3:N2} MB)" -f $i, $dir.Name, $dir.LastWriteTime, $size
        Write-Host $infoMsg -ForegroundColor Gray
    }
    Write-Host "===================================================================" -ForegroundColor Cyan
    
    $indexInput = Read-Host "Selecione o número do backup que deseja restaurar"
    if ($indexInput -match "^\d+$" -and [int]$indexInput -lt $directories.Count) {
        $selectedBackup = $directories[[int]$indexInput].Name
    } else {
        Write-Error "Seleção inválida. Operação restaurar cancelada."
        exit 1
    }
}

$backupPath = "$backupsRoot/$selectedBackup"
if (!(Test-Path $backupPath)) {
    Write-Error "O diretório de backup '$backupPath' não existe."
    exit 1
}

# Listar os arquivos de dump na pasta de backup
$dumpFiles = Get-ChildItem -Path $backupPath -Filter *.dump
if ($dumpFiles.Count -eq 0) {
    Write-Warning "Nenhum arquivo de dump (.dump) encontrado em '$backupPath'."
    exit 1
}

Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "INICIANDO RESTAURAÇÃO DO BACKUP: $selectedBackup" -ForegroundColor Cyan
Write-Host "===================================================================" -ForegroundColor Cyan

# Confirmação final de segurança se não for forçado
if (!$Force) {
    $confirm = Read-Host "AVISO: Os bancos de dados locais atuais serão sobrescritos por este backup. Digite 'CONFIRMAR' para continuar"
    if ($confirm -ne "CONFIRMAR") {
        Write-Host "Operação cancelada pelo usuário." -ForegroundColor Yellow
        exit 0
    }
}

foreach ($file in $dumpFiles) {
    $db = $file.BaseName
    Write-Host "Restaurando banco: $db..." -ForegroundColor Yellow
    
    $tempFile = "/tmp/$db.dump"
    
    # 1. Copiar dump para dentro do container (evita problemas de encoding do terminal host)
    docker cp $file.FullName "eixo_postgres:$tempFile"
    
    # 2. Encerrar conexões ativas com o banco para possibilitar a exclusão e recriação
    $terminateSql = "SELECT pg_terminate_backend(pg_stat_activity.pid) FROM pg_stat_activity WHERE pg_stat_activity.datname = '$db' AND pid <> pg_backend_pid();"
    docker exec eixo_postgres psql -U admin -d postgres -c "$terminateSql"
    
    # 3. Recriar o banco vazio
    docker exec eixo_postgres psql -U admin -d postgres -c "DROP DATABASE IF EXISTS $db;"
    docker exec eixo_postgres psql -U admin -d postgres -c "CREATE DATABASE $db OWNER admin;"
    
    # 4. Restaurar usando pg_restore dentro do container
    docker exec eixo_postgres pg_restore -U admin -d $db -v $tempFile
    
    # 5. Limpar arquivo temporário no container
    docker exec eixo_postgres rm -f $tempFile
    
    $okMsg = "[OK] Banco de dados '{0}' restaurado!" -f $db
    Write-Host $okMsg -ForegroundColor Green
}

Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Processo de restauração concluído com sucesso." -ForegroundColor Green
Write-Host "===================================================================" -ForegroundColor Cyan
