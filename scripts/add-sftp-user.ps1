# ==============================================================================
# Script de Provisionamento de Usuário SFTP (Bravo Admin CLI)
# ==============================================================================
param (
    [Parameter(Mandatory=$true)]
    [string]$Username,

    [Parameter(Mandatory=$true)]
    [string]$Password
)

$ErrorActionPreference = "Stop"

# 1. Carregar Configurações
$PSScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ConfigSSH = Join-Path $PSScriptRoot "config-ssh.ps1"
$UsersConfLocal = Join-Path $PSScriptRoot "..\infra\docker\sftp\users.conf"

if (Test-Path $ConfigSSH) { . $ConfigSSH }

Write-Host "`n[SFTP] Provisionamento de Usuário: $Username" -ForegroundColor Cyan
Write-Host "-------------------------------------------"

# Menu de Seleção de Alvo
Write-Host "Onde deseja aplicar esta configuração?" -ForegroundColor Yellow
Write-Host "1) Apenas Local (Docker Desktop)"
Write-Host "2) Apenas AWS (Servidor $SSH_HOST)"
Write-Host "3) Ambos (Local + AWS)"
$target = Read-Host "`nOpção"

$applyLocal = ($target -eq "1" -or $target -eq "3")
$applyAWS = ($target -eq "2" -or $target -eq "3")

# 2. Formatar Linha de Configuração
$UserLine = "${Username}:${Password}:1001:100:upload,processed"

# 3. Aplicar Localmente
if ($applyLocal) {
    if (Test-Path $UsersConfLocal) {
        $currentContent = Get-Content $UsersConfLocal
        if ($currentContent -match "^${Username}:") {
            Write-Warning "Usuário '$Username' já existe localmente. Pulando escrita local."
        } else {
            Add-Content -Path $UsersConfLocal -Value $UserLine
            Write-Host "[OK] Arquivo local atualizado." -ForegroundColor Green
        }
    } else {
        # Criar arquivo se não existir
        New-Item -ItemType File -Path $UsersConfLocal -Force | Out-Null
        Add-Content -Path $UsersConfLocal -Value $UserLine
        Write-Host "[OK] Arquivo local criado e atualizado." -ForegroundColor Green
    }
}

# 4. Aplicar na AWS
if ($applyAWS) {
    if ($SSH_HOST -and (Test-Path $SSH_KEY)) {
        Write-Host "[AWS] Conectando em $($SSH_USER)@$($SSH_HOST)..." -ForegroundColor Yellow
        try {
            $RemotePath = "/opt/eixo-core/infra/docker/sftp/users.conf"
            # Cria pasta, adiciona linha e reinicia container
            ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no "$($SSH_USER)@$($SSH_HOST)" "sudo mkdir -p /opt/eixo-core/infra/docker/sftp && echo '$UserLine' | sudo tee -a $RemotePath > /dev/null && sudo chown -R $($SSH_USER):$($SSH_USER) /opt/eixo-core/infra/docker/sftp && sudo docker restart eixo_sftp"
            Write-Host "[OK] Sincronização remota concluída na AWS." -ForegroundColor Green
        } catch {
            Write-Host "[ERRO] Falha na conexão AWS: $($_.Exception.Message)" -ForegroundColor Red
        }
    } else {
        Write-Error "Configurações SSH não encontradas para aplicação remota."
    }
}

Write-Host "`n✅ Operação concluída com sucesso!" -ForegroundColor Green
Write-Host "O usuário deve conectar via porta 2222." -ForegroundColor Gray
