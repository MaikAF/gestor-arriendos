@echo off
title Iniciar Gestor Inmobiliario
echo ============================================
echo   Iniciando Gestor Inmobiliario Completo
echo ============================================
start "Backend Gestor Arriendos" "%~dp0start-backend.bat"
start "Frontend Gestor Arriendos" "%~dp0start-frontend.bat"
echo Servidores iniciados en terminales independientes.
