param (
    [Parameter(Mandatory = $false)]
    [int]$Ambiente = 0
)

# Carrega variáveis do arquivo .env se ele existir
if (Test-Path ".env") {
    Get-Content .env | ForEach-Object {
        if ($_ -match "^(?<name>[^#=]+)=(?<value>.*)$") {
            $name = $Matches['name'].Trim()
            $value = $Matches['value'].Trim().Trim('"').Trim("'")
            if ($name) { [System.Environment]::SetEnvironmentVariable($name, $value) }
        }
    }
}

# Se não informado por parâmetro, pergunta ao usuário
if ($Ambiente -eq 0) {
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "  ATUALIZAR AMBIENTE DOCKER - PLATFORM" -ForegroundColor Cyan
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "Selecione o ambiente para atualizar:"
    Write-Host "1 - Admin (Production Mode)"
    Write-Host "2 - Sandbox (Testing Mode)"
    Write-Host "-------------------------------------------"
    $Ambiente = Read-Host "Opção (1 ou 2)"
}

$ComposeFiles = @("-f", "infra/docker/docker-compose.infra.yml")

switch ($Ambiente) {
    1 {
        Write-Host ">>> Atualizando ambiente ADMIN..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.admin.yml")
        $Env:DB_NAME = if ($Env:DB_NAME) { $Env:DB_NAME } else { "platform_db" }
        $Env:SFTP_HOST = if ($Env:SFTP_HOST) { $Env:SFTP_HOST } else { "eixo_sftp" }
        $Env:SFTP_PORT = if ($Env:SFTP_PORT) { $Env:SFTP_PORT } else { "22" }
        $Env:SFTP_USER = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
        $Env:SFTP_PASS = if ($Env:SFTP_PASS) { $Env:SFTP_PASS } else { "password" }
        $Env:INTERNAL_BACKEND_URL = if ($Env:INTERNAL_BACKEND_URL) { $Env:INTERNAL_BACKEND_URL } else { "http://eixo_backend:3000" }
    }
    2 {
        Write-Host ">>> Atualizando ambiente SANDBOX..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.sandbox.yml")
        $Env:DB_NAME = "sandbox_db"
    }
    Default {
        Write-Host "Opção inválida!" -ForegroundColor Red
        exit
    }
}

# Inclui o override se existir
if (Test-Path "infra/docker/docker-compose.override.yml") {
    $ComposeFiles += @("-f", "infra/docker/docker-compose.override.yml")
}

# Garante que a rede externa eixo-gateway existe
$NetworkExists = docker network ls --filter name=eixo-gateway -q
if (-not $NetworkExists) {
    Write-Host ">>> Criando rede isolada 'eixo-gateway'..." -ForegroundColor Yellow
    docker network create eixo-gateway
}

# Garante que o banco de dados do ambiente existe (postgres pode já ter volume antigo)
$DbMap = @{ 1 = "platform_db"; 2 = "sandbox_db"; 3 = "bravo_db" }
$DbName = $DbMap[[int]$Ambiente]
if ($DbName) {
    $PgRunning = docker ps --filter name=eixo_postgres -q
    if ($PgRunning) {
        $exists = docker exec eixo_postgres psql -U admin -d template1 -tAc "SELECT 1 FROM pg_database WHERE datname = '$DbName'" 2>$null
        if ($exists -ne "1") {
            Write-Host ">>> Criando banco '$DbName'..." -ForegroundColor Yellow
            docker exec eixo_postgres psql -U admin -d template1 -c "CREATE DATABASE $DbName;" 2>$null
        }
    }
}

# Copia os arquivos do diretorio /client/ para o backend/frontend antes do build do Docker
Write-Host ">>> Sincronizando arquivos locais do modulo client..." -ForegroundColor Magenta
if (Test-Path "client/backend/modules") {
    $modules = Get-ChildItem "client/backend/modules" -Directory
    foreach ($module in $modules) {
        $moduleName = $module.Name
        New-Item -ItemType Directory -Path "backend/src/modules/client/$moduleName" -Force | Out-Null
        Copy-Item -Path "client/backend/modules/$moduleName/*" -Destination "backend/src/modules/client/$moduleName" -Recurse -Force
    }
}
if (Test-Path "client/frontend/modules") {
    $modules = Get-ChildItem "client/frontend/modules" -Directory
    foreach ($module in $modules) {
        $moduleName = $module.Name
        New-Item -ItemType Directory -Path "frontend/src/modules/client/$moduleName" -Force | Out-Null
        Copy-Item -Path "client/frontend/modules/$moduleName/*" -Destination "frontend/src/modules/client/$moduleName" -Recurse -Force
    }
}
if (Test-Path "client/frontend/public") {
    Copy-Item -Path "client/frontend/public/*" -Destination "frontend/public" -Recurse -Force
}

# Executa o comando de atualização com o nome do projeto fixo para preservar volumes
$ProjectName = "core2"
Write-Host "Executando: docker-compose -p $ProjectName $($ComposeFiles -join ' ') up -d --build" -ForegroundColor Gray
docker-compose -p $ProjectName @ComposeFiles up -d --build

# Garante as permissões de escrita no SFTP
Write-Host ">>> Ajustando permissões do SFTP..." -ForegroundColor Yellow
$sftpUser = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
docker exec -u root eixo_sftp chown root:root "/home/$sftpUser"
docker exec -u root eixo_sftp chmod 755 "/home/$sftpUser"
docker exec -u root eixo_sftp chown -R 1001:100 "/home/$sftpUser/upload" "/home/$sftpUser/processed"

if ($LASTEXITCODE -eq 0) {
    Write-Host "-------------------------------------------" -ForegroundColor Green
    Write-Host "  AMBIENTE ATUALIZADO COM SUCESSO!         " -ForegroundColor Green
    Write-Host "-------------------------------------------" -ForegroundColor Green
}
else {
    Write-Host "-------------------------------------------" -ForegroundColor Red
    Write-Host "  ERRO AO ATUALIZAR AMBIENTE.              " -ForegroundColor Red
    Write-Host "-------------------------------------------" -ForegroundColor Red
}
