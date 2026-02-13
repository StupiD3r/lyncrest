# Export Script for Finance Management System
# This script creates a zip file excluding node_modules and other unnecessary files

Write-Host "Exporting Finance Management System..." -ForegroundColor Green

# Get the current directory (project root)
$projectRoot = Get-Location
$projectName = Split-Path -Leaf $projectRoot
$parentDir = Split-Path -Parent $projectRoot
$exportFileName = "$projectName-export.zip"
$exportPath = Join-Path $parentDir $exportFileName

# Create a temporary directory for the export
$tempDir = Join-Path $env:TEMP "finance-export-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null

Write-Host "Copying files (excluding node_modules, dist, etc.)..." -ForegroundColor Yellow

# Copy files excluding node_modules, dist, and other ignored files
Get-ChildItem -Path $projectRoot -Recurse | Where-Object {
    $relativePath = $_.FullName.Substring($projectRoot.Length + 1)
    $shouldExclude = $false
    
    # Exclude node_modules
    if ($relativePath -match "\\node_modules\\|^node_modules\\") { $shouldExclude = $true }
    # Exclude dist folders
    if ($relativePath -match "\\dist\\|^dist\\|\\dist-ssr\\|^dist-ssr\\") { $shouldExclude = $true }
    # Exclude database files
    if ($relativePath -match "\.sqlite$|\.sqlite3$|\.db$") { $shouldExclude = $true }
    # Exclude log files
    if ($relativePath -match "\.log$") { $shouldExclude = $true }
    # Exclude .git folder
    if ($relativePath -match "^\.git\\|\\\.git\\") { $shouldExclude = $true }
    # Exclude cache folders
    if ($relativePath -match "\\\.cache\\|^\.cache\\") { $shouldExclude = $true }
    
    -not $shouldExclude
} | ForEach-Object {
    $relativePath = $_.FullName.Substring($projectRoot.Length + 1)
    $destPath = Join-Path $tempDir $relativePath
    $destDir = Split-Path -Parent $destPath
    
    if (-not (Test-Path $destDir)) {
        New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    }
    
    if (-not $_.PSIsContainer) {
        Copy-Item $_.FullName -Destination $destPath -Force
    }
}

Write-Host "Creating zip file..." -ForegroundColor Yellow

# Create zip file
if (Test-Path $exportPath) {
    Remove-Item $exportPath -Force
}

Compress-Archive -Path "$tempDir\*" -DestinationPath $exportPath -Force

# Clean up temporary directory
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "`nExport complete!" -ForegroundColor Green
Write-Host "File saved to: $exportPath" -ForegroundColor Cyan
Write-Host "`nFile size: $([math]::Round((Get-Item $exportPath).Length / 1MB, 2)) MB" -ForegroundColor Cyan
Write-Host "`nYou can now share this file with your friend!" -ForegroundColor Green
