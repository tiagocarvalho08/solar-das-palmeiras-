# Script de Atalho para Upload de Teste SFTP
Write-Host "Iniciando upload de teste via SFTP..." -ForegroundColor Cyan

# Verifica se o Node.js está instalado
if (!(Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Erro: Node.js não encontrado. Instale o Node.js para rodar este script." -ForegroundColor Red
    exit
}

# Verifica se o arquivo de origem existe
$localFile = "C:\Users\uliss\Downloads\teste.csv"
if (!(Test-Path $localFile)) {
    Write-Host "❌ Erro: Arquivo não encontrado em $localFile" -ForegroundColor Red
    Write-Host "Por favor, coloque um arquivo chamado 'teste.csv' na sua pasta de Downloads." -ForegroundColor Yellow
    exit
}

# Entra na pasta backend para usar os node_modules de lá (onde está o ssh2-sftp-client)
$originalPath = Get-Location
cd backend

# Executa o script Node.js
node ..\scripts\ftp-test-upload.js

# Volta para a pasta original
cd $originalPath
