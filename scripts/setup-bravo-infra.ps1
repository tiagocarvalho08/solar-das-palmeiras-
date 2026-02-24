# ==============================================================================
# Script de Automação de Infraestrutura BRAVO
# Faz o resize do disco e configura o SSL na EC2 via SSH
# ==============================================================================

# --- CARREGAR CONFIGURAÇÃO ---
$ConfigPath = Join-Path $PSScriptRoot "config-ssh.ps1"
if (Test-Path $ConfigPath) { . $ConfigPath }
else { Write-Error "Arquivo de configuração não encontrado: $ConfigPath"; exit }

# --- FUNÇÃO EXECUTAR SSH ---
function Invoke-SSHCommand {
    param([string]$Command)
    Write-Host "`n> Executando: $Command" -ForegroundColor Cyan
    ssh -i $SSH_KEY -o StrictHostKeyChecking=no "$SSH_USER@$SSH_HOST" $Command
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ ERRO: O comando SSH falhou (Exit Code: $LASTEXITCODE)." -ForegroundColor Red
        return $false
    }
    return $true
}

Clear-Host
Write-Host "====================================================" -ForegroundColor Blue
Write-Host "   🚀 AUTOMAÇÃO INFRAESTRUTURA BRAVO" -ForegroundColor Blue
Write-Host "====================================================" -ForegroundColor Blue

# --- PASSO 1: RESIZE DO DISCO ---
Write-Host "`n[PASSO 1] Expandindo Filesystem na EC2..." -ForegroundColor Yellow
Write-Host "(Certifique-se que já alterou para 16GB no Console AWS)" -ForegroundColor Gray

# Ajustado para dispositivos NVMe (padrão em instâncias mais novas da AWS)
Invoke-SSHCommand "sudo growpart /dev/nvme0n1 1"
Invoke-SSHCommand "sudo resize2fs /dev/nvme0n1p1"
Invoke-SSHCommand "df -h /"

Write-Host "`n✅ Verificação de disco concluída." -ForegroundColor Green

# --- INTERMEDIÁRIO: DEPLOY ---
Write-Host "`n----------------------------------------------------"
Write-Host "⚠️  PASSOS NO GITHUB NECESSÁRIOS" -ForegroundColor Magenta
Write-Host "Para que os próximos passos funcionem, você precisa:"
Write-Host "1. Merge 'feat/campanha-bravo' -> 'core' (Isso ativa o Nginx e o Script de SSL)"
Write-Host "2. Merge 'feat/campanha-bravo' -> 'client-bravo' (Isso ativa o BRAVO)"
Write-Host "Aguarde os deploys terminarem antes de seguir."
Write-Host "----------------------------------------------------"

$confirm = Read-Host "`nOs deploys terminaram e o DNS já está funcionando? (S/N)"
if ($confirm -ne "S") {
    Write-Host "`n❌ Cancelado. Execute o script novamente para o SSL quando os deploys estiverem prontos." -ForegroundColor Red
    exit
}

# --- PASSO 3: CONFIGURAR SSL (LET'S ENCRYPT) ---
Write-Host "`n[PASSO 3] Configurando Let's Encrypt (SSL)..." -ForegroundColor Yellow

# Verifica se o script existe antes de rodar
$script_path = "/opt/eixo-core/scripts/setup-letsencrypt.sh"
Write-Host "> Verificando se o script existe na EC2..." -ForegroundColor Gray
$exists = ssh -i $SSH_KEY -o StrictHostKeyChecking=no "$SSH_USER@$SSH_HOST" "test -f $script_path && echo 'OK' || echo 'MISSING'"

if ($exists.Trim() -eq "OK") {
    Invoke-SSHCommand "sudo bash $script_path"
    Write-Host "`n====================================================" -ForegroundColor Green
    Write-Host "   🎉 TUDO PRONTO! Acesso via HTTPS liberado." -ForegroundColor Green
    Write-Host "====================================================" -ForegroundColor Green
}
else {
    Write-Host "`n❌ ERRO: O script $script_path não foi encontrado na EC2." -ForegroundColor Red
    Write-Host "Provavelmente o deploy da branch 'core' ainda não terminou ou não foi feito o merge." -ForegroundColor Red
}
