<#
.SYNOPSIS
    Script para visualizar logs do servidor EC2 via SSH.
.DESCRIPTION
    Conecta ao servidor via SSH e executa o comando docker logs para o container especificado.
.PARAMETER Environment
    O ambiente para o qual deseja ver os logs (admin ou sandbox).
.PARAMETER KeyPath
    O caminho para o arquivo de chave SSH (.pem).
.PARAMETER UserName
    O nome de usuário para conexão SSH (ex: ubuntu).
.PARAMETER HostName
    O endereço DNS ou IP do host EC2.
.EXAMPLE
    .\get-remote-logs.ps1 -Environment sandbox -KeyPath "C:\chaves\minha-chave.pem" -UserName ubuntu -HostName ec2-xxx.compute-1.amazonaws.com
#>

param (
    [Parameter(Mandatory = $true)]
    [ValidateSet("admin", "sandbox")]
    [string]$Environment,

    [Parameter(Mandatory = $true)]
    [string]$KeyPath,

    [Parameter(Mandatory = $true)]
    [string]$UserName,

    [Parameter(Mandatory = $true)]
    [string]$HostName
)

$Container = ""
if ($Environment -eq "admin") {
    $Container = "eixo_backend"
}
elseif ($Environment -eq "sandbox") {
    $Container = "sandbox_backend"
}

Write-Host "==== 📋 Conectando ao host $HostName para ver logs de $Container ====" -ForegroundColor Cyan

# Executa o comando SSH
ssh -i "$KeyPath" "$($UserName)@$($HostName)" "docker logs --tail 200 $Container"
