"""Módulo puro de seguridad de red: orígenes y hosts permitidos.

No importa main, database ni fastapi.
"""
from typing import Optional

ORIGENES_PERMITIDOS = (
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",   # /docs de FastAPI
)

HOSTS_PERMITIDOS = ("localhost", "127.0.0.1")


def origen_permitido(origin: Optional[str]) -> bool:
    """None o "" (sin header Origin: curl, misma página) → True; si no,
    coincidencia exacta con ORIGENES_PERMITIDOS.

    No se normaliza: "http://localhost:3000/", "HTTP://localhost:3000",
    "http://localhost:3001", "null" y "http://evil.com" → False.
    """
    if origin is None or origin == "":
        return True
    return origin in ORIGENES_PERMITIDOS
