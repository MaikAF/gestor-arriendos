from sqlalchemy import Column, Integer, String, Date, Float
from database import Base

class Propiedad(Base):
    __tablename__ = "propiedades"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String, nullable=False)
    foto_portada = Column(String, nullable=True)  # Ruta relativa en uploads
    contrato_pdf = Column(String, nullable=True)  # Ruta relativa en uploads
    fecha_inicio = Column(Date, nullable=False)
    fecha_termino = Column(Date, nullable=False)
    fecha_ultimo_ipc = Column(Date, nullable=False)
    monto_arriendo = Column(Float, nullable=False)
    carpeta_videos_local = Column(String, nullable=True)  # Ruta absoluta de Windows
    arrendatario_nombre = Column(String, nullable=True)
    arrendatario_telefono = Column(String, nullable=True)
    arrendatario_email = Column(String, nullable=True)
    dia_pago = Column(Integer, nullable=True)  # Día del mes (1-31) en que se cobra el arriendo
    pagado_hasta = Column(String, nullable=True)  # Último mes cubierto "YYYY-MM"

class Configuracion(Base):
    __tablename__ = "configuraciones"

    id = Column(Integer, primary_key=True, autoincrement=True)
    clave = Column(String, unique=True, index=True, nullable=False)
    valor = Column(String, nullable=True)

