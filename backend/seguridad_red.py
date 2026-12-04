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


def leer_puerto(valor: Optional[str]) -> Optional[int]:
    """Devuelve un entero de 1 a 65535, o None si es inválido, vacío o None."""
    if valor is None or valor == "":
        return None
    try:
        puerto = int(valor)
        if 1 <= puerto <= 65535:
            return puerto
        return None
    except ValueError:
        return None


def origen_permitido(origin: Optional[str], puerto_propio: Optional[int] = None) -> bool:
    """None o "" (sin header Origin: curl, misma página) → True; si no,
    coincidencia exacta con ORIGENES_PERMITIDOS.

    Si puerto_propio no es None, también acepta http://127.0.0.1:{puerto_propio}
    y http://localhost:{puerto_propio}.

    No se normaliza: "http://localhost:3000/", "HTTP://localhost:3000",
    "http://localhost:3001", "null" y "http://evil.com" → False.
    """
    if origin is None or origin == "":
        return True

    if origin in ORIGENES_PERMITIDOS:
        return True

    if puerto_propio is not None:
        if origin == f"http://127.0.0.1:{puerto_propio}":
            return True
        if origin == f"http://localhost:{puerto_propio}":
            return True

    return False
