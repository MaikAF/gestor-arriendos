@echo off
title Generar instalador - Gestor Inmobiliario
cd /d "%~dp0"
echo ============================================
echo   Generando instalador de Gestor Inmobiliario
echo ============================================

:: 1. Entorno virtual del backend
if not exist backend\venv\Scripts\python.exe goto :sin_venv

:: 2. Dependencias de build (PyInstaller)
echo Instalando dependencias de build...
backend\venv\Scripts\python.exe -m pip install -r backend\requirements-build.txt
if errorlevel 1 (set "PASO=instalar las dependencias de build" & goto :error)

:: 3. Frontend compilado (frontend\dist)
echo Compilando el frontend...
pushd frontend
call npm run build
if errorlevel 1 (popd & set "PASO=compilar el frontend" & goto :error)
popd

:: 4. Ejecutable en modo carpeta (packaging\dist\GestorInmobiliario)
echo Generando ejecutable con PyInstaller...
backend\venv\Scripts\python.exe -m PyInstaller --noconfirm --clean --distpath packaging\dist --workpath packaging\build packaging\gestor.spec
if errorlevel 1 (set "PASO=generar el ejecutable con PyInstaller" & goto :error)

:: 5. Licencias de terceros (THIRD_PARTY_LICENSES.txt, se incluye en el instalador)
echo Generando licencias de terceros...
backend\venv\Scripts\python.exe packaging\licencias_terceros.py
if errorlevel 1 (set "PASO=generar las licencias de terceros" & goto :error)

:: 6. Inno Setup
set "ISCC_PATH=%LOCALAPPDATA%\Programs\Inno Setup 6\ISCC.exe"
if exist "%ISCC_PATH%" goto :compilar
set "ISCC_PATH=%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if exist "%ISCC_PATH%" goto :compilar
goto :sin_innosetup

:compilar
echo Compilando el instalador...
"%ISCC_PATH%" packaging\instalador.iss
if errorlevel 1 (set "PASO=compilar el instalador con Inno Setup" & goto :error)

echo.
echo Instalador generado en packaging\Output\
pause
exit /b 0

:sin_venv
echo Ejecuta install.bat primero.
pause
exit /b 1

:sin_innosetup
echo No se encontro Inno Setup 6. Instalalo con: winget install JRSoftware.InnoSetup
pause
exit /b 1

:error
echo Error en el paso: %PASO%.
pause
exit /b 1
