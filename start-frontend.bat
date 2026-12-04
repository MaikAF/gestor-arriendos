@echo off
title Frontend - Gestor Inmobiliario
echo ============================================
echo   Iniciando Frontend React/Vite (Puerto 3000)
echo ============================================
cd /d "%~dp0frontend"
if exist node_modules goto :iniciar
echo No se encontraron las dependencias del frontend (frontend\node_modules). Ejecuta install.bat desde la carpeta del proyecto.
pause
exit /b 1

:iniciar
npm run dev
pause
