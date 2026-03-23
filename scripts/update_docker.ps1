param (
    [Parameter(Mandatory = $false)]
    [int]$Ambiente = 0
)

# Se não informado por parâmetro, pergunta ao usuário
if ($Ambiente -eq 0) {
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "  ATUALIZAR AMBIENTE DOCKER - BRAVO PLATFORM" -ForegroundColor Cyan
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "Selecione o ambiente para atualizar:"
    Write-Host "1 - Core (Admin)"
    Write-Host "2 - Sandbox"
    Write-Host "3 - Bravo"
    Write-Host "-------------------------------------------"
    $Ambiente = Read-Host "Opção (1, 2 ou 3)"
}

$ComposeFiles = @("-f", "infra/docker/docker-compose.infra.yml")

switch ($Ambiente) {
    1 {
        Write-Host ">>> Atualizando ambiente CORE (Admin)..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.admin.yml")
    }
    2 {
        Write-Host ">>> Atualizando ambiente SANDBOX..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.sandbox.yml")
    }
    3 {
        Write-Host ">>> Atualizando ambiente BRAVO..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.bravo.yml")
    }
    Default {
        Write-Host "Opção inválida!" -ForegroundColor Red
        exit
    }
}

# Inclui o override se existir na raiz (necessário para ambiente local)
if (Test-Path "infra/docker/docker-compose.override.yml") {
    $ComposeFiles += @("-f", "infra/docker/docker-compose.override.yml")
}

# Executa o comando de atualização com o nome do projeto fixo para preservar volumes
$ProjectName = "core2"
Write-Host "Executando: docker-compose -p $ProjectName $($ComposeFiles -join ' ') up -d --build" -ForegroundColor Gray
docker-compose -p $ProjectName @ComposeFiles up -d --build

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
