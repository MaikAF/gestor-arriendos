"""Módulo puro para lanzador y gestión de instancia única.

No importa main, fastapi ni database.
"""
import json
import os
import socket
import threading
import time
import urllib.request
from pathlib import Path
from typing import Optional


class RegistroActividad:
    """Thread-safe registro de latidos de actividad."""

    def __init__(self, reloj=None):
        if reloj is None:
            reloj = time.monotonic
        self._reloj = reloj
        self._lock = threading.Lock()
        self._ultimo: Optional[float] = None

    def registrar(self) -> None:
        """Guarda el tiempo actual como último latido."""
        with self._lock:
            self._ultimo = self._reloj()

    @property
    def ultimo(self) -> Optional[float]:
        """Devuelve el último latido o None si no ha habido actividad."""
        with self._lock:
            return self._ultimo


ACTIVIDAD = RegistroActividad()

ESPERA_INICIAL = 180  # s sin ningún latido desde el arranque → apagar
ESPERA_SIN_LATIDO = 150  # s desde el último latido → apagar


def debe_cerrar(
    ahora: float,
    inicio: float,
    ultimo: Optional[float],
    espera_inicial: float = ESPERA_INICIAL,
    espera_sin_latido: float = ESPERA_SIN_LATIDO,
) -> bool:
    """Determina si el servidor debe cerrarse por inactividad."""
    if ultimo is None:
        return (ahora - inicio) > espera_inicial
    return (ahora - ultimo) > espera_sin_latido


def puerto_libre(host: str = "127.0.0.1") -> int:
    """Encuentra un puerto libre bindeando a (host, 0) y leyendo el puerto."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind((host, 0))
        return sock.getsockname()[1]


def leer_instancia(archivo: Path) -> Optional[dict]:
    """Lee instancia.json. Devuelve None si no existe, no es JSON o puerto inválido."""
    if not archivo.exists():
        return None

    try:
        with open(archivo, "r", encoding="utf-8") as f:
            datos = json.load(f)
    except (json.JSONDecodeError, OSError):
        return None

    puerto = datos.get("puerto")
    if not isinstance(puerto, int) or not (1 <= puerto <= 65535):
        return None

    pid = datos.get("pid")
    if not isinstance(pid, int):
        return None

    return {"puerto": puerto, "pid": pid}


def escribir_instancia(archivo: Path, puerto: int, pid: int) -> None:
    """Escribe instancia.json con puerto y pid."""
    with open(archivo, "w", encoding="utf-8") as f:
        json.dump({"puerto": puerto, "pid": pid}, f)


def instancia_responde(puerto: int, timeout: float = 2.0) -> bool:
    """POST a /api/latido y devuelve True solo si responde 200 y JSON con app == 'GestorInmobiliario'."""
    import urllib.error

    url = f"http://127.0.0.1:{puerto}/api/latido"
    try:
        req = urllib.request.Request(url, method="POST")
        with urllib.request.urlopen(req, timeout=timeout) as response:
            if response.status != 200:
                return False
            data = json.loads(response.read().decode("utf-8"))
            return data.get("app") == "GestorInmobiliario"
    except (urllib.error.URLError, urllib.error.HTTPError, json.JSONDecodeError, OSError, TimeoutError):
        return False