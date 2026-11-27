@echo off
title Gestor Inmobiliario - Lanzador
echo ===================================================
echo       Iniciando Gestor Inmobiliario de Arriendos
echo ===================================================

:: Verificar si el Backend esta activo en el puerto 8000
netstat -ano | findstr :8000 | findstr LISTENING >nul
if %errorlevel% neq 0 (
    echo Iniciando servidor Backend FastAPI...
    start "Backend Gestor Arriendos" /min cmd /c "%~dp0start-backend.bat"
) else (
    echo Servidor Backend ya se encuentra en ejecucion.
)

:: Verificar si el Frontend esta activo en el puerto 3000
netstat -ano | findstr :3000 | findstr LISTENING >nul
if %errorlevel% neq 0 (
    echo Iniciando servidor Frontend Vite...
    start "Frontend Gestor Arriendos" /min cmd /c "%~dp0start-frontend.bat"
) else (
    echo Servidor Frontend ya se encuentra en ejecucion.
)

:: Breve espera para que los servicios respondan
echo Abriendo aplicacion en el navegador...
timeout /t 2 /nobreak >nul

:: Abrir navegador predeterminado en localhost:3000
start http://localhost:3000
