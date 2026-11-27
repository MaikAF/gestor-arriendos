"""
Cálculo de fechas de pago y avisos de cobro próximo.
Módulo independiente: no importa `main` ni `database`.
"""

import calendar
from datetime import date, timedelta
from typing import Optional, Tuple, Dict


AVISO_PAGO_DIAS = 5


def proxima_fecha_pago(dia_pago: int, hoy: date) -> date:
    """
    Calcula la próxima fecha de pago dado un día de pago.
    
    - Toma el día `dia_pago` del mes de `hoy`, ajustado al último día del mes
      si este no existe (por ejemplo, 31 en febrero → 28 o 29; usa `calendar.monthrange`).
    - Si esa fecha es >= hoy, la devuelve; si no, devuelve la del mes siguiente,
      también ajustada y pasando de diciembre a enero.
    """
    # Ajustar el día al último del mes si es necesario
    _, ultimo_dia_mes = calendar.monthrange(hoy.year, hoy.month)
    dia_ajustado = min(dia_pago, ultimo_dia_mes)
    
    fecha_actual_mes = date(hoy.year, hoy.month, dia_ajustado)
    
    if fecha_actual_mes >= hoy:
        return fecha_actual_mes
    
    # Si ya pasó, calcular la fecha del mes siguiente
    if hoy.month == 12:
        siguiente_mes = date(hoy.year + 1, 1, dia_ajustado)
    else:
        _, ultimo_dia_siguiente = calendar.monthrange(hoy.year, hoy.month + 1)
        dia_ajustado_siguiente = min(dia_pago, ultimo_dia_siguiente)
        siguiente_mes = date(hoy.year, hoy.month + 1, dia_ajustado_siguiente)
    
    return siguiente_mes


def calcular_aviso_pago(dia_pago: Optional[int], hoy: date) -> Tuple[Optional[date], Optional[Dict]]:
    """
    Calcula la próxima fecha de pago y el aviso de pago correspondiente.
    
    Devuelve (proxima_fecha, aviso) según el contrato:
    - Si `dia_pago` es None, devuelve (None, None).
    - Si la fecha está a 0-5 días, devuelve el aviso correspondiente.
    - Si está más lejos, solo devuelve la fecha sin aviso.
    """
    if dia_pago is None:
        return None, None
    
    fecha = proxima_fecha_pago(dia_pago, hoy)
    
    dias_restantes = (fecha - hoy).days
    
    if dias_restantes > 5:
        return fecha, None
    
    # Mensajes según la cantidad de días
    mensajes = {
        0: "Hoy es día de pago.",
        1: "El pago vence mañana."
    }
    
    if dias_restantes in mensajes:
        mensaje = mensajes[dias_restantes]
    else:
        mensaje = f"El pago vence en {dias_restantes} días."
    
    aviso = {
        "dias_restantes": dias_restantes,
        "mensaje": mensaje
    }
    
    return fecha, aviso