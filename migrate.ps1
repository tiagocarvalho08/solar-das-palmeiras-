$diffOutput = git diff --name-status origin/sandbox-260305...origin/client-bravo-2603052209

foreach ($line in $diffOutput) {
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    
    $line = $line.Trim()
    $parts = $line -split '\s+'
    $status = $parts[0].Trim()
    
    $file1 = ""
    $file2 = ""
    
    if ($status -match "^R" -or $status -match "^C") {
        $file1 = $parts[1].Trim()
        $file2 = $parts[2].Trim()
    }
    else {
        $file1 = $parts[1].Trim()
    }
    
    $file1 = $file1 -replace "\\", "/"
    if ($file2) { $file2 = $file2 -replace "\\", "/" }

    $exclude = $false
    
    # Exclude directories
    if ($file1 -match "^frontend/public/" -or $file2 -match "^frontend/public/") { $exclude = $true }
    if ($file1 -match "^frontend/src/modules/client/" -or $file2 -match "^frontend/src/modules/client/") { $exclude = $true }
    if ($file1 -match "^backend/src/modules/client/" -or $file2 -match "^backend/src/modules/client/") { $exclude = $true }
    
    # Exclude deletions/moves from old campaigns folders
    if ($file1 -match "^backend/src/modules/campaigns/" -or $file2 -match "^backend/src/modules/campaigns/") { $exclude = $true }
    if ($file1 -match "^frontend/src/modules/campaigns/" -or $file2 -match "^frontend/src/modules/campaigns/") { $exclude = $true }
    
    if (-not $exclude) {
        if ($status -match "^M" -or $status -match "^A") {
            try {
                git checkout origin/client-bravo-2603052209 -- $file1
                Write-Host "Checked out $file1"
            }
            catch {
                Write-Host "Failed to checkout $file1"
            }
        }
        elseif ($status -match "^D") {
            try {
                git rm -f --ignore-unmatch $file1
                Write-Host "Removed $file1"
            }
            catch {
                Write-Host "Failed to remove $file1"
            }
        }
    }
}
