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
_RE_PREFIJO_UUID = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}_")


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


def validar_meses_atraso(valor: Optional[str]) -> int:
    """
    Valida el número de meses de atraso.

    - Vacío o None → ValueError("Los meses de atraso son obligatorios.")
    - Si no cumple la regex ^-?[0-9]{1,3}$ o queda fuera de -12..120 →
      ValueError("Los meses de atraso deben ser un número entero entre -12 y 120.")
    - Aplica strip() antes de validar (" 5 " se acepta, igual que en
      validar_dia_pago). Rechaza "+5", "1_0", "١٢" y "2.5".
    """
    if valor is None:
        raise ValueError("Los meses de atraso son obligatorios.")

    valor_stripped = valor.strip()
    if not valor_stripped:
        raise ValueError("Los meses de atraso son obligatorios.")

    # Rechaza signo +, dígitos no ASCII, etc.
    if not re.match(r"^-?[0-9]{1,3}$", valor_stripped):
        raise ValueError("Los meses de atraso deben ser un número entero entre -12 y 120.")

    valor_int = int(valor_stripped)
    if valor_int < -12 or valor_int > 120:
        raise ValueError("Los meses de atraso deben ser un número entero entre -12 y 120.")

    return valor_int


def nombre_seguro_archivo(nombre: Optional[str]) -> str:
    """
    Devuelve solo el último componente del nombre de archivo, sea cual sea el
    separador de ruta. Convierte "\" en "/" y toma lo que sigue al último "/".
    Lanza ValueError si el nombre está vacío, es "." o "..", o no hay nombre.
    """
    if nombre is None:
        raise ValueError("Nombre de archivo no válido.")

    nombre = nombre.replace("\\", "/").strip()
    ultimo = nombre.rsplit("/", 1)[-1].strip()

    if not ultimo or ultimo in (".", ".."):
        raise ValueError("Nombre de archivo no válido.")

    return ultimo


def nombre_visible_planilla(nombre: str) -> str:
    """
    Si el nombre empieza con un UUID seguido de "_" y lo que sigue no está
    vacío, devuelve lo que sigue (el nombre real sin el prefijo UUID).
    De lo contrario, devuelve el nombre sin cambios.
    """
    coincide = _RE_PREFIJO_UUID.match(nombre)
    if coincide:
        resto = nombre[coincide.end():]
        if resto:
            return resto
    return nombre
