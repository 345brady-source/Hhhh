@echo off
rem Double-click this file to install (first time) and start Prospector, then open http://localhost:8080
powershell -NoProfile -ExecutionPolicy Bypass -Command "& { $s = Join-Path $env:TEMP 'setup-prospector.ps1'; Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/345brady-source/Hhhh/claude/quirky-mccarthy-ei4mx8/prospector/deploy/windows/setup-prospector.ps1' -OutFile $s; & $s }"
pause
