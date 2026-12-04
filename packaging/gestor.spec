# -*- mode: python ; coding: utf-8 -*-
"""
PyInstaller spec de Gestor Inmobiliario.
Empaqueta la aplicación en modo carpeta (onedir) para el instalador de Inno Setup.
Se ejecuta desde build.bat:  python -m PyInstaller ... packaging\\gestor.spec
SPECPATH lo define PyInstaller (carpeta de este archivo).
"""
import os
from PyInstaller.utils.hooks import collect_submodules

raiz = os.path.abspath(os.path.join(SPECPATH, '..'))
backend = os.path.join(raiz, 'backend')

a = Analysis(
    [os.path.join(backend, 'lanzador.py')],
    pathex=[backend],
    binaries=[],
    datas=[
        # Frontend compilado (npm run build); rutas.carpeta_frontend() lo busca en _MEIPASS/frontend_dist
        (os.path.join(raiz, 'frontend', 'dist'), 'frontend_dist'),
    ],
    hiddenimports=[
        'main',
        'selector_carpeta',
        'multipart',
    ] + collect_submodules('uvicorn'),
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['pytest'],
    noarchive=False,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,          # onedir: los binarios van en COLLECT
    name='GestorInmobiliario',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,                      # UPX aumenta los falsos positivos de antivirus
    console=False,                  # sin ventana de consola
    disable_windowed_traceback=False,
    icon=os.path.join(raiz, 'multimedia', 'icon.ico'),
)

coll = COLLECT(
    exe,
    a.binaries,
    a.datas,
    strip=False,
    upx=False,
    name='GestorInmobiliario',
)
