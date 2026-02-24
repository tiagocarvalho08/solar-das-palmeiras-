<#
.SYNOPSIS
    Script para visualizar logs do servidor EC2 via SSH.
.DESCRIPTION
    Conecta ao servidor via SSH e executa o comando docker logs para o container especificado.
    Usa configurações padrão de config-ssh.ps1 se os parâmetros não forem fornecidos.
.PARAMETER Environment
    O ambiente para o qual deseja ver os logs (admin, sandbox ou bravo).
.PARAMETER KeyPath
    O caminho para o arquivo de chave SSH (.pem). Padrão do config-ssh.ps1.
.PARAMETER UserName
    O nome de usuário para conexão SSH (ex: ubuntu). Padrão do config-ssh.ps1.
.PARAMETER HostName
    O endereço DNS ou IP do host EC2. Padrão do config-ssh.ps1.
.EXAMPLE
    .\get-remote-logs.ps1 -Environment bravo
#>

# --- CARREGAR CONFIGURAÇÃO ---
$ConfigPath = Join-Path $PSScriptRoot "config-ssh.ps1"
if (Test-Path $ConfigPath) { . $ConfigPath }

param (
    [Parameter(Mandatory = $true, Position = 0)]
    [ValidateSet("admin", "sandbox", "bravo")]
    [string]$Environment,

    [Parameter(Mandatory = $false)]
    [string]$KeyPath = $SSH_KEY,

    [Parameter(Mandatory = $false)]
    [string]$UserName = $SSH_USER,

    [Parameter(Mandatory = $false)]
    [string]$HostName = $SSH_HOST
)

if (-not $KeyPath -or -not $UserName -or -not $HostName) {
    Write-Error "Configurações SSH ausentes. Preencha o config-ssh.ps1 ou forneça os parâmetros."
    exit
}

$Container = ""
switch ($Environment) {
    "admin" { $Container = "eixo_backend" }
    "sandbox" { $Container = "sandbox_backend" }
    "bravo" { $Container = "bravo_backend" }
}

Write-Host "==== 📋 Conectando ao host $HostName para ver logs de $Container ====" -ForegroundColor Cyan

# Executa o comando SSH
ssh -i "$KeyPath" -o StrictHostKeyChecking=no "$($UserName)@$($HostName)" "docker logs --tail 200 $Container"
