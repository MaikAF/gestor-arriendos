@echo off
title Backend - Gestor Inmobiliario
echo ============================================
echo   Iniciando Backend FastAPI (Puerto 8000)
echo ============================================
cd /d "%~dp0backend"
call venv\Scripts\activate.bat
uvicorn main:app --reload --host 127.0.0.1 --port 8000
pause
