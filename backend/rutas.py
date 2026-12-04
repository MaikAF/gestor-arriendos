"""Módulo puro para rutas de datos y frontend.

No importa main, fastapi ni database.
"""
import os
import sys
from pathlib import Path
from typing import Optional

APP_NOMBRE = "GestorInmobiliario"


def empaquetado(frozen: Optional[bool] = None) -> bool:
    """Devuelve True si la app está empaquetada con PyInstaller.
    
    El parámetro frozen permite sobreescribir el valor (útil para testing).
    """
    if frozen is not None:
        return frozen
    return getattr(sys, "frozen", False)


def carpeta_datos(
    entorno=None, frozen=None, base_backend=None
) -> Path:
    """Devuelve la carpeta de datos según el entorno.

    Orden de prioridad:
    1. Si GESTOR_DATA_DIR existe y no está vacío → su valor
    2. Si frozen=True → %LOCALAPPDATA%/GestorInmobiliario (o ~/AppData/... si falta)
    3. Si no → base_backend (el comportamiento actual en desarrollo)

    No crea nada.
    """
    if entorno is None:
        entorno = os.environ

    if frozen is None:
        frozen = empaquetado()

    if base_backend is None:
        base_backend = Path(__file__).resolve().parent

    # Caso 1: GESTOR_DATA_DIR definido y no vacío
    gestor_data_dir = entorno.get("GESTOR_DATA_DIR", "")
    if gestor_data_dir:
        return Path(gestor_data_dir)

    # Caso 2: Empaquetado
    if frozen:
        localappdata = entorno.get("LOCALAPPDATA")
        if localappdata:
            return Path(localappdata) / APP_NOMBRE
        else:
            return Path.home() / "AppData" / "Local" / APP_NOMBRE

    # Caso 3: Desarrollo
    return base_backend


def preparar_carpeta_datos(
    entorno=None, frozen=None, base_backend=None
) -> Path:
    """Crea la carpeta de datos y sus subdirectorios de uploads.

    Llama a carpeta_datos(), crea la carpeta y uploads/contratos,
    uploads/portadas y uploads/planillas, y devuelve la carpeta.
    """
    datos_dir = carpeta_datos(entorno, frozen, base_backend)

    datos_dir.mkdir(parents=True, exist_ok=True)
    (datos_dir / "uploads" / "contratos").mkdir(parents=True, exist_ok=True)
    (datos_dir / "uploads" / "portadas").mkdir(parents=True, exist_ok=True)
    (datos_dir / "uploads" / "planillas").mkdir(parents=True, exist_ok=True)

    return datos_dir


def carpeta_frontend(
    frozen=None, meipass=None, base_backend=None
) -> Optional[Path]:
    """Devuelve la ruta al frontend compilado si existe index.html.

    Si frozen → meipass/frontend_dist
    Si no → base_backend/../frontend/dist

    Devuelve None si no existe index.html.
    """
    if frozen is None:
        frozen = empaquetado()

    if base_backend is None:
        base_backend = Path(__file__).resolve().parent

    if meipass is None:
        meipass = getattr(sys, "_MEIPASS", None)

    if frozen:
        frontend_dir = Path(meipass) / "frontend_dist"
    else:
        frontend_dir = base_backend.parent / "frontend" / "dist"

    index_html = frontend_dir / "index.html"
    if index_html.exists():
        return frontend_dir

    return None


def comando_selector(
    ruta_inicial: str,
    archivo_salida: Path,
    frozen=None,
    ejecutable=None,
    base_backend=None,
) -> list:
    """Construye el comando para ejecutar el selector de carpeta.

    Si frozen → [ejecutable, "--seleccionar-carpeta"]
    Si no → [ejecutable, base_backend/selector_carpeta.py]

    En ambos casos se agrega ruta_inicial (si no está vacía) y
    "--salida", str(archivo_salida).
    """
    if frozen is None:
        frozen = empaquetado()

    if ejecutable is None:
        ejecutable = sys.executable

    if base_backend is None:
        base_backend = Path(__file__).resolve().parent

    if frozen:
        cmd = [ejecutable, "--seleccionar-carpeta"]
    else:
        cmd = [ejecutable, str(base_backend / "selector_carpeta.py")]

    if ruta_inicial:
        cmd.append(ruta_inicial)

    cmd.extend(["--salida", str(archivo_salida)])

    return cmd