# ==============================================================================
# Script de Renovação Manual dos Certificados SSL via SSH
# ==============================================================================

# Carregar configurações do SSH centralizadas
$ConfigPath = Join-Path $PSScriptRoot "config-ssh.ps1"
if (Test-Path $ConfigPath) { 
    . $ConfigPath 
}

if ([string]::IsNullOrWhiteSpace($SSH_KEY) -or [string]::IsNullOrWhiteSpace($SSH_USER) -or [string]::IsNullOrWhiteSpace($SSH_HOST)) {
    Write-Error "Configurações SSH ausentes. Preencha o config-ssh.ps1 primeiro."
    exit 1
}

Write-Host "=== Iniciando conexao SSH com o servidor $SSH_HOST ===" -ForegroundColor Cyan
Write-Host "Chave utilizada: $SSH_KEY" -ForegroundColor DarkGray

if (-not (Test-Path $SSH_KEY)) {
    Write-Error "ERRO: A chave privada '$SSH_KEY' nao foi encontrada localmente!"
    exit 1
}

Write-Host "Executando script de configuracao de SSL na EC2..." -ForegroundColor Yellow

# Executa o comando SSH remoto para rodar o setup do Let's Encrypt
ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$SSH_USER@$SSH_HOST" "sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh"

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n=== Renovacao concluida com sucesso! ===" -ForegroundColor Green
    Write-Host "Por favor, verifique se o site admin.eixotech.com.br esta acessivel com HTTPS valido." -ForegroundColor Cyan
} else {
    Write-Host "`n=== Ocorreu um erro durante a execucao remota! ===" -ForegroundColor Red
}
