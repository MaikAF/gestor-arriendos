@echo off
title Instalacion - Gestor Inmobiliario
cd /d "%~dp0"
echo ============================================
echo   Instalando Gestor Inmobiliario
echo ============================================

:: 1. Python 3.12
py -3.12 --version >nul 2>&1
if errorlevel 1 goto :sin_python

:: 2. Entorno virtual del backend (se reutiliza si ya existe)
if exist backend\venv\Scripts\python.exe goto :venv_existe
echo Creando entorno virtual en backend\venv...
py -3.12 -m venv backend\venv
if errorlevel 1 (set "PASO=crear el entorno virtual" & goto :error)
goto :deps_backend
:venv_existe
echo Entorno virtual existente: se reutiliza.

:deps_backend
:: 3. Dependencias del backend
backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
if errorlevel 1 (set "PASO=instalar las dependencias del backend" & goto :error)

:: 4. Node.js
where npm >nul 2>&1
if errorlevel 1 goto :sin_npm

:: 5. Dependencias del frontend (npm es un .cmd: requiere "call")
pushd frontend
call npm install
if errorlevel 1 (popd & set "PASO=instalar las dependencias del frontend" & goto :error)
popd

echo.
echo Instalacion completa. Inicia la aplicacion con start-app.bat o con el acceso directo.
pause
exit /b 0

:sin_python
echo No se encontro Python 3.12. Instalalo desde https://www.python.org/downloads/ y vuelve a ejecutar install.bat.
pause
exit /b 1

:sin_npm
echo No se encontro Node.js (npm). Instalalo desde https://nodejs.org/ y vuelve a ejecutar install.bat.
pause
exit /b 1

:error
echo Error en el paso: %PASO%.
pause
exit /b 1
