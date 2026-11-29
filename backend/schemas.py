from pydantic import BaseModel, Field
from datetime import date
from typing import Optional, List, Any


class AlertaInfo(BaseModel):
    color: str  # 'rojo', 'amarillo', 'naranja', 'verde'
    motivo: str
    urgente: bool

class AvisoPago(BaseModel):
    dias_restantes: int
    mensaje: str


class EstadoPago(BaseModel):
    codigo: str
    mensaje: str


class PropiedadBase(BaseModel):
    nombre: str
    fecha_inicio: date
    fecha_termino: date
    fecha_ultimo_ipc: date
    monto_arriendo: float
    carpeta_videos_local: Optional[str] = None
    arrendatario_nombre: Optional[str] = None
    arrendatario_telefono: Optional[str] = None
    arrendatario_email: Optional[str] = None
    dia_pago: Optional[int] = None

class PropiedadCreate(PropiedadBase):
    pass

class PropiedadResponse(PropiedadBase):
    id: int
    foto_portada: Optional[str] = None
    contrato_pdf: Optional[str] = None
    alerta: Optional[AlertaInfo] = None
    proxima_fecha_pago: Optional[date] = None
    aviso_pago: Optional[AvisoPago] = None
    pagado_hasta: Optional[str] = None
    meses_atraso: Optional[int] = None
    estado_pago: Optional[EstadoPago] = None

    model_config = {
        "from_attributes": True
    }

class HojaCalculoInfo(BaseModel):
    configurado: bool
    ruta: Optional[str] = None
    nombre: Optional[str] = None
    tamano: Optional[str] = None
    ultima_modificacion: Optional[str] = None
    hojas: list[str] = []
    hoja_activa: Optional[str] = None
    encabezados: list[str] = []
    filas: list[list[Any]] = []
    total_filas: int = 0
    total_columnas: int = 0
    error: Optional[str] = None

