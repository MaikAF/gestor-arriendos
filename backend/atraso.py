"""Módulo puro de cálculo de atraso de pagos.

No importa `main`, `database`, `models` ni `fastapi`. Puede importar de `pagos.py`
si le sirve. Todas las funciones reciben `hoy` como parámetro para poder ser
testeado con fechas fijas.
"""

import calendar
from datetime import date
from typing import Optional
import re

ATRASO_MIN, ATRASO_MAX = -12, 120


def fecha_cobro(anio: int, mes: int, dia_pago: int) -> date:
    """Devuelve la fecha de cobro ajustada al último día del mes si es necesario.

    Si el día de pago no existe en ese mes (ej. 31 de febrero), se ajusta al
    último día del mismo.
    """
    _, ultimo_dia = calendar.monthrange(anio, mes)
    dia_ajustado = min(dia_pago, ultimo_dia)
    return date(anio, mes, dia_ajustado)


def ultimo_periodo_vencido(dia_pago: int, hoy: date) -> str:
    """Devuelve "YYYY-MM": el mes más reciente cuya fecha de cobro es
    ESTRICTAMENTE anterior a hoy.

    - Si la fecha de cobro de este mes es anterior a hoy → devuelve este mes.
    - Si no (todavía no llegó el día de pago) → devuelve el mes anterior
      (enero → diciembre del año anterior).
    """
    fecha = fecha_cobro(hoy.year, hoy.month, dia_pago)
    if fecha < hoy:
        return f"{hoy.year}-{hoy.month:02d}"
    else:
        if hoy.month == 1:
            return f"{hoy.year - 1}-12"
        else:
            return f"{hoy.year}-{hoy.month - 1:02d}"


def sumar_meses(periodo: str, n: int) -> str:
    """Añade o resta n meses a un periodo "YYYY-MM". n puede ser negativo.

    >>> sumar_meses("2026-12", 1)
    "2027-01"
    >>> sumar_meses("2027-01", -1)
    "2026-12"
    >>> sumar_meses("2026-05", -17)
    "2024-12"
    """
    anio, mes = map(int, periodo.split("-"))
    nuevo_mes = mes + n
    nuevo_anio = anio + nuevo_mes // 12
    nuevo_mes = nuevo_mes % 12
    if nuevo_mes == 0:
        nuevo_mes = 12
        nuevo_anio -= 1
    return f"{nuevo_anio}-{nuevo_mes:02d}"


def diferencia_meses(desde: str, hasta: str) -> int:
    """Devuelve la diferencia en meses: hasta − desde.

    >>> diferencia_meses("2026-11", "2026-12")
    1
    >>> diferencia_meses("2026-12", "2026-11")
    -1
    """
    anio_desde, mes_desde = map(int, desde.split("-"))
    anio_hasta, mes_hasta = map(int, hasta.split("-"))
    return (anio_hasta - anio_desde) * 12 + (mes_hasta - mes_desde)


def meses_atraso(pagado_hasta: Optional[str], dia_pago: Optional[int], hoy: date) -> Optional[int]:
    """Calcula los meses de atraso a partir de `pagado_hasta` y `dia_pago`.

    Devuelve None si falta alguno de los dos o si `pagado_hasta` no cumple el
    formato YYYY-MM con mes válido.

    El atraso se calcula como: diferencia_meses(ultimo_periodo_vencido, pagado_hasta).
    - Si el resultado es positivo → propiedad atrasada.
    - Si es negativo → pago adelantado.
    - Si es 0 → al día.
    """
    if pagado_hasta is None or dia_pago is None:
        return None

    # Validar formato YYYY-MM con mes 01-12
    if not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", pagado_hasta):
        return None

    ult_vencido = ultimo_periodo_vencido(dia_pago, hoy)
    return diferencia_meses(pagado_hasta, ult_vencido)


def pagado_hasta_desde_atraso(meses: int, dia_pago: int, hoy: date) -> str:
    """Dado N meses de atraso, calcula el `pagado_hasta` resultante.

    "Editar el atraso a N → pagado_hasta = ultimo_periodo_vencido − N meses."
    """
    ult_vencido = ultimo_periodo_vencido(dia_pago, hoy)
    return sumar_meses(ult_vencido, -meses)


def estado_pago(meses: Optional[int]) -> dict:
    """Devuelve {"codigo", "mensaje"} según la tabla de estados.

    None        → sin_registrar, "Estado de pago sin registrar."
    0           → al_dia, "Al día."
    1           → atrasado, "1 mes de atraso."
    n > 1       → atrasado, "{n} meses de atraso."
    -1          → adelantado, "1 mes pagado por adelantado."
    -n (n > 1)  → adelantado, "{n} meses pagados por adelantado."
    """
    if meses is None:
        return {"codigo": "sin_registrar", "mensaje": "Estado de pago sin registrar."}
    elif meses == 0:
        return {"codigo": "al_dia", "mensaje": "Al día."}
    elif meses == 1:
        return {"codigo": "atrasado", "mensaje": "1 mes de atraso."}
    elif meses > 1:
        return {"codigo": "atrasado", "mensaje": f"{meses} meses de atraso."}
    elif meses == -1:
        return {"codigo": "adelantado", "mensaje": "1 mes pagado por adelantado."}
    else:  # meses < -1
        n = -meses
        return {"codigo": "adelantado", "mensaje": f"{n} meses pagados por adelantado."}