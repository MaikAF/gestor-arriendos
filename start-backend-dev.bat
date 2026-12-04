@echo off
title Backend (desarrollo) - Gestor Inmobiliario
echo ============================================
echo   Iniciando Backend FastAPI (Puerto 8000)
echo ============================================
cd /d "%~dp0backend"
if exist venv\Scripts\activate.bat goto :iniciar
echo No se encontro el entorno virtual (backend\venv). Ejecuta install.bat desde la carpeta del proyecto.
pause
exit /b 1

:iniciar
call venv\Scripts\activate.bat
uvicorn main:app --reload --host 127.0.0.1 --port 8000
pause
