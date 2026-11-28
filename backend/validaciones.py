"""
Validaciones de datos de entrada. Módulo independiente: no importa `main` ni `database`.
"""

import os
import re
from typing import Optional, Tuple

EXTENSIONES_PLANILLA = (".xlsx", ".xlsm", ".csv")

_RE_TELEFONO = re.compile(r"^[0-9+()\-\s]{6,30}$")
_RE_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_RE_DIA = re.compile(r"[0-9]{1,2}")


def validar_extension_planilla(ruta: str) -> None:
    """
    Valida que la extensión del archivo sea una planilla permitida.
    Lanza ValueError si la extensión no está en EXTENSIONES_PLANILLA.
    """
    _, ext = os.path.splitext(ruta)
    if ext.lower() not in EXTENSIONES_PLANILLA:
        raise ValueError("Formato de archivo no permitido. Debe ser .xlsx, .xlsm o .csv")


def validar_contacto(
    nombre: Optional[str],
    telefono: Optional[str],
    email: Optional[str],
) -> Tuple[str, Optional[str], Optional[str]]:
    """
    Valida y normaliza el contacto del arrendatario.
    Devuelve (nombre, telefono | None, email | None). Lanza ValueError con un mensaje para el usuario.
    """
    nombre = (nombre or "").strip()
    telefono = (telefono or "").strip() or None
    email = (email or "").strip() or None

    if not nombre:
        raise ValueError("El nombre del arrendatario es obligatorio.")
    if len(nombre) > 120:
        raise ValueError("El nombre del arrendatario no puede superar 120 caracteres.")

    if telefono is not None and not _RE_TELEFONO.fullmatch(telefono):
        raise ValueError("El teléfono del arrendatario no es válido.")

    if email is not None and (len(email) > 254 or not _RE_EMAIL.fullmatch(email)):
        raise ValueError("El correo del arrendatario no es válido.")

    return nombre, telefono, email


def validar_dia_pago(valor: Optional[str]) -> int:
    """
    Valida el día de pago mensual.
    - Si está vacío o None → ValueError con "El día de pago es obligatorio."
    - Si no es entero o está fuera de rango 1..31 → ValueError con "El día de pago debe ser un número entre 1 y 31."
    """
    if valor is None:
        raise ValueError("El día de pago es obligatorio.")

    valor_stripped = valor.strip()
    if not valor_stripped:
        raise ValueError("El día de pago es obligatorio.")

    # Solo dígitos ASCII: int() aceptaría "+5", "1_0" o dígitos Unicode.
    if not _RE_DIA.fullmatch(valor_stripped):
        raise ValueError("El día de pago debe ser un número entre 1 y 31.")
    dia = int(valor_stripped)

    if dia < 1 or dia > 31:
        raise ValueError("El día de pago debe ser un número entre 1 y 31.")

    return dia
