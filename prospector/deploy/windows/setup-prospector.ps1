# Prospector one-click setup for Windows.
# Installs Node.js LTS and Git if missing (via winget), downloads or updates the code into
# Documents\Prospector, installs dependencies, checks port 25, optionally sets Prospector to start
# automatically at logon (hidden, logging to a file), adds a desktop shortcut, and opens http://localhost:8080.
$ErrorActionPreference = 'Stop'
$Branch = 'claude/quirky-mccarthy-ei4mx8'
$Repo = 'https://github.com/345brady-source/Hhhh.git'
$Dir = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Prospector'
$App = Join-Path $Dir 'prospector'
$TaskName = 'Prospector'

function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
function Need($cmd) { -not (Get-Command $cmd -ErrorAction SilentlyContinue) }

Write-Host "`n== Prospector setup ==`n" -ForegroundColor Cyan

# 1. Node.js 22+ and Git
if ((Need node) -or (Need git)) {
  if (Need winget) {
    Write-Host 'winget is not available. Install Node.js LTS from https://nodejs.org and Git from https://git-scm.com, then run this again.' -ForegroundColor Red
    Read-Host 'Press Enter to close'; exit 1
  }
  if (Need node) { Write-Host 'Installing Node.js LTS...'; winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements }
  if (Need git) { Write-Host 'Installing Git...'; winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements }
  Refresh-Path
}
if ((Need node) -or (Need git)) {
  Write-Host 'Node.js or Git was installed but is not on the PATH yet. Close this window and double-click Start Prospector again (or restart Windows).' -ForegroundColor Yellow
  Read-Host 'Press Enter to close'; exit 1
}
$nodeMajor = [int]((node --version).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 22) {
  Write-Host "Node.js $nodeMajor is too old (need 22 or newer). Updating..." -ForegroundColor Yellow
  winget upgrade -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  Refresh-Path
}

# 2. Stop a running copy (auto-start task) before updating
if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) { Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue }

# 3. Download or update the code
if (Test-Path (Join-Path $Dir '.git')) {
  Write-Host "Updating code in $Dir..."
  git -C $Dir fetch origin $Branch
  git -C $Dir checkout $Branch
  git -C $Dir pull --ff-only origin $Branch
} else {
  Write-Host "Downloading code to $Dir..."
  git clone -b $Branch $Repo $Dir
}
Set-Location $App
Write-Host 'Installing dependencies (the first time takes a minute)...'
npm install --no-audit --no-fund

# 4. Port 25 (needed for checking that a mailbox exists before emailing it)
Write-Host "`nChecking whether this internet connection allows mailbox checks (outbound port 25)..."
$p25 = Test-NetConnection -ComputerName 'gmail-smtp-in.l.google.com' -Port 25 -WarningAction SilentlyContinue
if ($p25.TcpTestSucceeded) {
  Write-Host 'Port 25 is open: Prospector can verify mailboxes itself.' -ForegroundColor Green
} else {
  Write-Host 'Port 25 is BLOCKED by your internet provider (common on home connections).' -ForegroundColor Yellow
  Write-Host 'Prospector will not email an address it cannot verify. Pick one in the app:' -ForegroundColor Yellow
  Write-Host '  - Settings: add a MillionVerifier API key (about $0.0005 per check), or'
  Write-Host '  - Desks & inboxes: tick "Send when the mailbox check is impossible" (riskier: more bounces).'
}

# 5. Desktop shortcut to the control panel
$desktop = [Environment]::GetFolderPath('Desktop')
Set-Content -Path (Join-Path $desktop 'Prospector.url') -Value "[InternetShortcut]`r`nURL=http://localhost:8080/`r`n"

# 6. Optional: start automatically at logon, hidden, logging to data\prospector.log
$runner = Join-Path $App 'deploy\windows\run-hidden.ps1'
$answer = Read-Host "`nStart Prospector automatically (hidden) every time you log in to Windows? Type YES to enable, or press Enter to skip"
$autoOk = $false
if ($answer -ceq 'YES') {
  try {
  $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$runner`""
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description 'Prospector lead engine (UI on http://localhost:8080)' -Force | Out-Null
  Start-ScheduledTask -TaskName $TaskName
  Write-Host "`nProspector is running in the background and will start at every logon." -ForegroundColor Green
  Write-Host "Log file: $App\data\prospector.log. To stop it: Task Scheduler > Prospector > End (or Disable)."
  Write-Host 'Keep the PC awake (Settings > System > Power: Sleep = Never) so it can work around the clock.'
  Start-Sleep 5
  Start-Process 'http://localhost:8080'
  Read-Host 'Press Enter to close this window (Prospector keeps running)'
  $autoOk = $true
  } catch {
    Write-Host "Could not create the auto-start task ($($_.Exception.Message)). Starting in this window instead." -ForegroundColor Yellow
  }
}
if (-not $autoOk) {
  Write-Host "`nStarting Prospector in this window. Keep it open while you use it; close it to stop.`n" -ForegroundColor Green
  Start-Job { Start-Sleep 5; Start-Process 'http://localhost:8080' } | Out-Null
  npm start
}
