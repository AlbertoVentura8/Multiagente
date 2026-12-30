@echo off
title Panel de vida
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node. Instala la version LTS desde https://nodejs.org y repite.
) else (
  node arrancar.mjs
)
pause
