# scripts/fix-lf.ps1
# Garante que o script init-multiple-dbs.sh esteja com finais de linha LF e sem UTF-8 BOM

$filePath = "$PSScriptRoot/init-multiple-dbs.sh"
if (Test-Path $filePath) {
    Write-Host "Corrigindo codificacao de $filePath..." -ForegroundColor Yellow
    $content = [System.IO.File]::ReadAllText($filePath)
    
    # Remover UTF-8 BOM se presente
    $content = $content -replace "^\xEF\xBB\xBF", ""
    $content = $content -replace "`u{FEFF}", ""
    
    # Substituir CRLF por LF
    $content = $content -replace "`r`n", "`n"
    $content = $content -replace "`r", "`n"
    
    # Escrever em UTF-8 sem BOM
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($filePath, $content, $utf8NoBom)
    Write-Host "[OK] Codificacao corrigida para Unix LF e sem BOM." -ForegroundColor Green
} else {
    Write-Warning "Arquivo $filePath nao encontrado."
}
