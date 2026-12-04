#!/usr/bin/env python
"""
Script independiente para abrir el diálogo nativo de selección de carpeta en Windows.
Uso: python selector_carpeta.py [ruta_inicial]
Salida: JSON en una sola línea: {"ruta": "<ruta>|null}
"""

import os
import sys
import json
from typing import Optional

import tkinter as tk
from tkinter import filedialog


def normalizar_ruta_inicial(ruta: str | None) -> str | None:
    """
    Normaliza una ruta inicial para el selector de carpetas.
    Devuelve el path normalizado si existe y es una carpeta, de lo contrario None.
    """
    if not ruta:
        return None
    
    ruta_normalizada = os.path.normpath(ruta)
    
    if os.path.exists(ruta_normalizada) and os.path.isdir(ruta_normalizada):
        return ruta_normalizada
    
    return None


def ruta_por_defecto(home: Optional[str] = None) -> Optional[str]:
    """
    Devuelve la primera carpeta de escritorio que exista, en este orden:
    home/Desktop, home/OneDrive/Desktop, home/OneDrive/Escritorio, home/Escritorio.
    Si ninguna existe, devuelve home si existe, y si no, None.
    """
    if home is None:
        home = os.path.expanduser("~")

    candidatos = [
        os.path.join(home, "Desktop"),
        os.path.join(home, "OneDrive", "Desktop"),
        os.path.join(home, "OneDrive", "Escritorio"),
        os.path.join(home, "Escritorio"),
    ]

    for candidato in candidatos:
        if os.path.exists(candidato) and os.path.isdir(candidato):
            return candidato

    if os.path.exists(home) and os.path.isdir(home):
        return home

    return None


def seleccionar_carpeta(ruta_inicial: str | None = None) -> dict:
    """
    Abre el diálogo nativo de selección de carpeta en Windows.
    Devuelve un diccionario con la ruta seleccionada o None si se cancela.
    """
    # Normalizar la ruta inicial, o usar una por defecto si no se dio una válida
    dir_inicial = normalizar_ruta_inicial(ruta_inicial) or ruta_por_defecto()
    
    # Crear ventana raíz de tkinter y ocultarla
    root = tk.Tk()
    root.withdraw()
    root.attributes('-topmost', True)
    # Traer la ventana al frente: Windows puede negarle el foco a un proceso en segundo plano
    root.update_idletasks()
    root.lift()
    root.focus_force()
    
    try:
        # Abrir el diálogo de selección de carpeta
        ruta = filedialog.askdirectory(
            title="Seleccionar carpeta multimedia",
            initialdir=dir_inicial,
            mustexist=True
        )
        
        if ruta:
            # Normalizar la ruta seleccionada
            ruta_normalizada = os.path.normpath(ruta)
            return {"ruta": ruta_normalizada}
        else:
            # El usuario canceló
            return {"ruta": None}
    finally:
        # Destruir la ventana raíz
        root.destroy()


if __name__ == "__main__":
    # Obtener ruta inicial opcional desde argumentos
    ruta_arg = sys.argv[1] if len(sys.argv) > 1 else None
    
    # Ejecutar selector y escribir resultado JSON en stdout
    resultado = seleccionar_carpeta(ruta_arg)
    print(json.dumps(resultado))