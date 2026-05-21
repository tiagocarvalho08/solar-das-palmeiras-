# ==============================================================================
# Executa a configuração do SSL (Let's Encrypt) remotamente no servidor
# ==============================================================================

# Carregar configurações do SSH
$ConfigPath = Join-Path $PSScriptRoot "config-ssh.ps1"
if (Test-Path $ConfigPath) { 
    . $ConfigPath 
}

if ([string]::IsNullOrWhiteSpace($SSH_KEY) -or [string]::IsNullOrWhiteSpace($SSH_USER) -or [string]::IsNullOrWhiteSpace($SSH_HOST)) {
    Write-Error "Configurações SSH ausentes. Preencha o config-ssh.ps1."
    exit
}

Write-Host "`n==== 🔒 Conectando ao host $SSH_HOST para configurar o SSL ====" -ForegroundColor Cyan

# Executa o comando SSH para rodar o script de SSL no servidor
ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$($SSH_USER)@$($SSH_HOST)" "sudo bash /opt/eixo-core/scripts/setup-letsencrypt.sh"

Write-Host "`n==== ✅ Processo Concluído ====" -ForegroundColor Green
