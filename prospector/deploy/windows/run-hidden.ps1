# Started by the "Prospector" scheduled task at logon: runs the engine with output in data\prospector.log.
$App = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $App
New-Item -ItemType Directory -Force -Path (Join-Path $App 'data') | Out-Null
$log = Join-Path $App 'data\prospector.log'
if ((Test-Path $log) -and ((Get-Item $log).Length -gt 20MB)) { Move-Item $log "$log.old" -Force }
& node --no-warnings src/cli.js all *>> $log
