param (
    [Parameter(Mandatory = $false)]
    [int]$Ambiente = 1
)

# Se não informado por parâmetro, pergunta ao usuário (Padrão: 1 - Core)
if ($Ambiente -eq 0) {
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "  ATUALIZAR FRONTEND APENAS - BRAVO PLATFORM" -ForegroundColor Cyan
    Write-Host "-------------------------------------------" -ForegroundColor Cyan
    Write-Host "Selecione o ambiente para atualizar o frontend:"
    Write-Host "1 - Core (Admin)"
    Write-Host "2 - Sandbox"
    Write-Host "3 - Bravo"
    Write-Host "-------------------------------------------"
    $Ambiente = Read-Host "Opção (1, 2 ou 3)"
}

$ComposeFiles = @("-f", "infra/docker/docker-compose.infra.yml")

switch ($Ambiente) {
    1 {
        Write-Host ">>> Atualizando FRONTEND do ambiente CORE (Admin)..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.admin.yml")
    }
    2 {
        Write-Host ">>> Atualizando FRONTEND do ambiente SANDBOX..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.sandbox.yml")
    }
    3 {
        Write-Host ">>> Atualizando FRONTEND do ambiente BRAVO..." -ForegroundColor Yellow
        $ComposeFiles += @("-f", "infra/docker/docker-compose.bravo.yml")
    }
    Default {
        Write-Host "Opção inválida!" -ForegroundColor Red
        exit
    }
}

# Inclui o override apenas para Core
if ($Ambiente -eq 1 -and (Test-Path "infra/docker/docker-compose.override.yml")) {
    $ComposeFiles += @("-f", "infra/docker/docker-compose.override.yml")
}

$ProjectName = "core2"
$ServiceToBuild = "frontend"

Write-Host "Executando: docker-compose -p $ProjectName $($ComposeFiles -join ' ') up -d --build $ServiceToBuild" -ForegroundColor Gray
docker-compose -p $ProjectName @ComposeFiles up -d --build $ServiceToBuild

if ($LASTEXITCODE -eq 0) {
    Write-Host "-------------------------------------------" -ForegroundColor Green
    Write-Host "  FRONTEND ATUALIZADO COM SUCESSO!         " -ForegroundColor Green
    Write-Host "-------------------------------------------" -ForegroundColor Green
}
else {
    Write-Host "-------------------------------------------" -ForegroundColor Red
    Write-Host "  ERRO AO ATUALIZAR FRONTEND.              " -ForegroundColor Red
    Write-Host "-------------------------------------------" -ForegroundColor Red
}
