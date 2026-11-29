# Prospector one-click setup for Windows.
# Installs Node.js LTS and Git if missing (via winget), downloads or updates the code into
# Documents\Prospector, installs dependencies, starts the engine and opens http://localhost:8080.
$ErrorActionPreference = 'Stop'
$Branch = 'claude/quirky-mccarthy-ei4mx8'
$Repo = 'https://github.com/345brady-source/Hhhh.git'
$Dir = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Prospector'

function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Need($cmd) { -not (Get-Command $cmd -ErrorAction SilentlyContinue) }

Write-Host "`n== Prospector setup ==`n" -ForegroundColor Cyan

if ((Need node) -or (Need git)) {
  if (Need winget) {
    Write-Host 'winget is not available. Install Node.js LTS from https://nodejs.org and Git from https://git-scm.com, then run this again.' -ForegroundColor Red
    Read-Host 'Press Enter to close'; exit 1
  }
  if (Need node) { Write-Host 'Installing Node.js LTS...'; winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements }
  if (Need git) { Write-Host 'Installing Git...'; winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements }
  Refresh-Path
}

$nodeMajor = [int]((node --version).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 22) {
  Write-Host "Node.js $nodeMajor is too old (need 22+). Updating..." -ForegroundColor Yellow
  winget upgrade -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  Refresh-Path
}

if (Test-Path (Join-Path $Dir '.git')) {
  Write-Host "Updating code in $Dir..."
  git -C $Dir fetch origin $Branch
  git -C $Dir checkout $Branch
  git -C $Dir pull --ff-only origin $Branch
} else {
  Write-Host "Downloading code to $Dir..."
  git clone -b $Branch $Repo $Dir
}

Set-Location (Join-Path $Dir 'prospector')
Write-Host 'Installing dependencies (first time takes a minute)...'
npm install --no-audit --no-fund

Write-Host "`nStarting Prospector. Keep this window open while you use it; close it to stop.`n" -ForegroundColor Green
Start-Job { Start-Sleep 4; Start-Process 'http://localhost:8080' } | Out-Null
npm start
