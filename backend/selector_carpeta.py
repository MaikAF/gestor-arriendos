#!/usr/bin/env python
"""
Script independiente para abrir el diálogo nativo de selección de carpeta en Windows.
Uso: python selector_carpeta.py [ruta_inicial]
Salida: JSON en una sola línea: {"ruta": "<ruta>|null}
"""

import argparse
import json
import os
import sys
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


def main(argv: list) -> int:
    """Ejecuta el selector de carpeta.

    Con argparse recibe ruta_inicial (posicional opcional) y --salida (opcional).
    Si viene --salida, escribe el JSON en ese archivo (UTF-8).
    En los dos casos, si sys.stdout no es None, lo imprime también.
    Devuelve 0.
    """
    parser = argparse.ArgumentParser(
        description="Selector de carpeta multimedia"
    )
    parser.add_argument(
        "ruta_inicial",
        nargs="?",
        help="Ruta inicial para el selector",
        default=None,
    )
    parser.add_argument(
        "--salida",
        help="Archivo donde escribir el JSON resultante",
        default=None,
    )
    args = parser.parse_args(argv)

    resultado = seleccionar_carpeta(args.ruta_inicial)

    if args.salida:
        with open(args.salida, "w", encoding="utf-8") as f:
            json.dump(resultado, f)

    if sys.stdout is not None:
        print(json.dumps(resultado))

    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))