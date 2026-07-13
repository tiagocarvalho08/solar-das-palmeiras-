param (
    [string]$BackupName,
    [string]$DatabaseName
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
    Write-Warning "Container 'eixo_postgres' não está ativo. O banco precisa estar operacional para realizar backups."
    exit 1
}

# Definir o nome do diretório e caminho final
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$dirName = if ($BackupName) { $BackupName } else { "backup_$timestamp" }
$backupPath = "storage/backups/$dirName"

# Criar diretório se não existir
if (!(Test-Path $backupPath)) {
    New-Item -ItemType Directory -Path $backupPath -Force | Out-Null
}

# Bancos de dados a fazer backup
$databases = if ($DatabaseName) { @($DatabaseName) } else { @("platform_db", "sandbox_db", "eixo_db", "bravo_db") }

Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "SQUADFORGE - SISTEMA DE BACKUP DE BANCO DE DADOS LOCAL" -ForegroundColor Cyan
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Destino: $backupPath" -ForegroundColor Gray

foreach ($db in $databases) {
    Write-Host "Iniciando backup do banco: $db..." -ForegroundColor Yellow
    
    $tempFile = "/tmp/$db.dump"
    $outFile = "$backupPath/$db.dump"
    
    # 1. Gerar o dump comprimido em formato customizado de forma isolada dentro do container
    docker exec eixo_postgres pg_dump -U admin -d $db -F c -b -f $tempFile
    
    if ($LASTEXITCODE -eq 0) {
        # 2. Copiar o dump gerado do container para a máquina host
        docker cp "eixo_postgres:$tempFile" $outFile
        
        # 3. Remover o dump temporário de dentro do container
        docker exec eixo_postgres rm -f $tempFile
        
        if (Test-Path $outFile) {
            $fileSize = (Get-Item $outFile).Length / 1MB
            $statusMsg = "[OK] Dump de {0} gerado com sucesso! ({1:N2} MB)" -f $db, $fileSize
            Write-Host $statusMsg -ForegroundColor Green
        } else {
            Write-Error "Erro ao copiar arquivo de dump de $db do container para a máquina host."
        }
    } else {
        $warnMsg = "[FAIL] Falha ao executar pg_dump para '{0}'. Certifique-se de que o banco existe." -f $db
        Write-Warning $warnMsg
    }
}

Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Processo de backup finalizado." -ForegroundColor Green
Write-Host "===================================================================" -ForegroundColor Cyan
