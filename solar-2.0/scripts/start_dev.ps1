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

# Inicia apenas o banco de dados via Docker
Write-Host "Iniciando Banco de Dados e SFTP via Docker..." -ForegroundColor Green

# Garante que o arquivo de usuários SFTP existe para evitar que o Docker crie uma pasta
$sftpConfPath = "infra/docker/sftp/users.conf"
if (!(Test-Path $sftpConfPath)) {
    Write-Host "Criando arquivo de configuração SFTP base..." -ForegroundColor Yellow
    New-Item -ItemType Directory -Path "infra/docker/sftp" -Force | Out-Null
    $sftpUser = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
    $sftpPass = if ($Env:SFTP_PASS) { $Env:SFTP_PASS } else { "password" }
    Set-Content -Path $sftpConfPath -Value "${sftpUser}:${sftpPass}:1001:100:upload,processed"
}

docker-compose -p core2 -f infra/docker/docker-compose.infra.yml up -d postgres sftp

# Aguarda o SFTP subir para aplicar as permissões de chroot (Necessário no Windows/Docker)
Start-Sleep -Seconds 2
$sftpUser = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
docker exec -u root eixo_sftp chown root:root "/home/$sftpUser"
docker exec -u root eixo_sftp chmod 755 "/home/$sftpUser"
docker exec -u root eixo_sftp chown -R 1001:100 "/home/$sftpUser/upload" "/home/$sftpUser/processed"


# Aguarda alguns segundos para garantir que o banco está pronto
Start-Sleep -Seconds 3

# Copia os arquivos do diretorio /client/ para simular o volume mount localmente
Write-Host "Iniciando Sincronizacao em tempo real de /client..." -ForegroundColor Magenta
Start-Process powershell -ArgumentList "-NoExit -Command `".\scripts\sync_client.ps1`""

Write-Host "Copiando arquivos iniciais do modulo client..." -ForegroundColor Magenta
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

# Copia assets publicos (logos, imagens do cliente)
if (Test-Path "client/frontend/public") {
    Write-Host "Sincronizando assets publicos (/public)..." -ForegroundColor Magenta
    Copy-Item -Path "client/frontend/public/*" -Destination "frontend/public" -Recurse -Force
}

# Comando para injetar as variáveis de ambiente na sessão e então iniciar o backend
# Comando para injetar as variáveis de ambiente na sessão e então iniciar o backend
# Detecta configurações do SFTP com prioridade para variáveis de ambiente
$sftpUser = if ($Env:SFTP_USER) { $Env:SFTP_USER } else { "client_user" }
$sftpPass = if ($Env:SFTP_PASS) { $Env:SFTP_PASS } else { "password" }
$dbName = if ($Env:DB_NAME) { $Env:DB_NAME } else { "platform_db" }

$backendVars = "`$env:FRONTEND_URL='http://localhost:5173'; `$env:DB_HOST='localhost'; `$env:DB_USER='admin'; `$env:DB_PASSWORD='password'; `$env:DB_NAME='$dbName'; `$env:DB_SYNCHRONIZE='false'; `$env:JWT_SECRET='super-secret'; `$env:SFTP_USER='$sftpUser'; `$env:SFTP_PASS='$sftpPass'; `$env:PORT='3000'; cd backend; if (-not (Test-Path 'node_modules')) { Write-Host 'Instalando dependencias do Backend...' -ForegroundColor Yellow; npm install }; npm run migration:run; npm run start:dev"

# Abre um novo terminal executando o Backend com Hot Reload
Write-Host "Iniciando Backend (NestJS com Hot Reload)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit -Command `"$backendVars`""

# Comando para o frontend
$frontendVars = 'cd frontend; if (-not (Test-Path "node_modules\.bin\vite.ps1")) { Write-Host "Instalando dependencias do Frontend..." -ForegroundColor Yellow; npm install }; npm run dev'

# Abre um novo terminal executando o Frontend com Hot Reload
Write-Host "Iniciando Frontend (Vite com Hot Reload)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit -Command `"$frontendVars`""

Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Ambiente de Desenvolvimento Rapido Iniciado!" -ForegroundColor Cyan
Write-Host "- Banco de Dados: Mantido o mesmo de antes (eixo_postgres no Docker)"
Write-Host "- Backend: Rodando nativamente com hot reload (http://localhost:3000)"
Write-Host "- Frontend: Rodando nativamente com hot reload (http://localhost:5173)"
Write-Host ""
Write-Host "As novas janelas do PowerShell irao exibir os logs das aplicacoes." -ForegroundColor Yellow
Write-Host "Voce pode fechar esta janela se desejar." -ForegroundColor Yellow
Write-Host "===================================================================" -ForegroundColor Cyan
