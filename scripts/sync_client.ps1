# scripts/sync_client.ps1
# Monitora a pasta /client e sincroniza as mudanças para /backend/src e /frontend/src em tempo real

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = Resolve-Path "client"
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

Write-Host "Watcher iniciado em: $($watcher.Path)" -ForegroundColor Gray

$action = {
    $path = $Event.SourceEventArgs.FullPath
    $changeType = $Event.SourceEventArgs.ChangeType
    $relativePath = $path.Replace((Resolve-Path "client").Path + "\", "")
    
    Write-Host "Alteração detectada: [$changeType] $relativePath" -ForegroundColor Cyan
    
    if ($relativePath -like "backend\modules\*") {
        $destPath = $relativePath.Replace("backend\modules\", "backend\src\modules\client\")
        $targetFile = Join-Path (Get-Location) $destPath
        $targetDir = Split-Path $targetFile -Parent
        if (-not (Test-Path $targetDir)) { New-Item -ItemType Directory -Path $targetDir -Force | Out-Null }
        if ($changeType -eq "Deleted") {
            if (Test-Path $targetFile) { Remove-Item $targetFile -Force }
        } else {
            Copy-Item -Path $path -Destination $targetFile -Force
        }
    }
    elseif ($relativePath -like "frontend\modules\*") {
        $destPath = $relativePath.Replace("frontend\modules\", "frontend\src\modules\client\")
        $targetFile = Join-Path (Get-Location) $destPath
        $targetDir = Split-Path $targetFile -Parent
        if (-not (Test-Path $targetDir)) { New-Item -ItemType Directory -Path $targetDir -Force | Out-Null }
        if ($changeType -eq "Deleted") {
            if (Test-Path $targetFile) { Remove-Item $targetFile -Force }
        } else {
            Copy-Item -Path $path -Destination $targetFile -Force
        }
    }
    elseif ($relativePath -like "frontend\public\*") {
        $destPath = $relativePath.Replace("frontend\public\", "frontend\public\")
        $targetFile = Join-Path (Get-Location) $destPath
        if ($changeType -eq "Deleted") {
            if (Test-Path $targetFile) { Remove-Item $targetFile -Force }
        } else {
            Copy-Item -Path $path -Destination $targetFile -Force
        }
    }
}

Register-ObjectEvent $watcher "Changed" -Action $action | Out-Null
Register-ObjectEvent $watcher "Created" -Action $action | Out-Null
Register-ObjectEvent $watcher "Deleted" -Action $action | Out-Null
Register-ObjectEvent $watcher "Renamed" -Action $action | Out-Null

Write-Host "Sync em tempo real ATIVO. Aguardando mudanças em /client..." -ForegroundColor Green

while ($true) { Start-Sleep -Seconds 1 }
