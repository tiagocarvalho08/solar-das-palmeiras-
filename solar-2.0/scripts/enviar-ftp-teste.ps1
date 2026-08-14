# Script de Atalho para Upload de Teste SFTP com Tunel SSH
Write-Host "Iniciando upload de teste via SFTP (AWS)..." -ForegroundColor Cyan

# Verifica se o Node.js esta instalado
if (!(Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Erro: Node.js nao encontrado. Instale o Node.js para rodar este script." -ForegroundColor Red
    exit
}

# Verifica se o arquivo de origem existe
$localFile = "C:\Users\uliss\Downloads\teste.csv"
if (!(Test-Path $localFile)) {
    Write-Host "Erro: Arquivo nao encontrado em $localFile" -ForegroundColor Red
    Write-Host "Por favor, coloque um arquivo chamado 'teste.csv' na sua pasta de Downloads." -ForegroundColor Yellow
    exit
}

# Carrega as configuracoes de SSH centralizadas
if (Test-Path "$PSScriptRoot\config-ssh.ps1") {
    . "$PSScriptRoot\config-ssh.ps1"
} else {
    Write-Host "Erro: Arquivo de configuracao config-ssh.ps1 nao encontrado em $PSScriptRoot." -ForegroundColor Red
    exit
}

Write-Host "Estabelecendo tunel SSH seguro com a AWS ($SSH_HOST)..." -ForegroundColor Yellow
$sshArgs = @("-i", $SSH_KEY, "-N", "-L", "2222:127.0.0.1:2222", "$SSH_USER@$SSH_HOST", "-o", "StrictHostKeyChecking=no")
$sshProcess = Start-Process ssh -ArgumentList $sshArgs -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 3

$originalPath = Get-Location

try {
    # Entra na pasta backend para usar os node_modules de la (onde esta o ssh2-sftp-client)
    cd backend

    # Forca a conexao a ir para o localhost (tunel SSH)
    $env:SFTP_HOST = "localhost"

    # Executa o script Node.js
    node ..\scripts\ftp-test-upload.js
}
finally {
    # Volta para a pasta original
    cd $originalPath

    # Garante o fechamento do tunel SSH
    if ($sshProcess -and -not $sshProcess.HasExited) {
        Write-Host "Fechando tunel SSH seguro..." -ForegroundColor Yellow
        Stop-Process -Id $sshProcess.Id -Force -ErrorAction SilentlyContinue
    }
}
