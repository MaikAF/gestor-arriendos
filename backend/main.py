import csv
import json
import os
import shutil
import subprocess
import tempfile
import uuid
from datetime import date, datetime
from pathlib import Path
from typing import List, Optional

import openpyxl
from fastapi import FastAPI, Depends, Form, File, UploadFile, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

import models
import schemas
from database import engine, get_db, DB_PATH
from migraciones import aplicar_migraciones
from rutas import carpeta_datos, carpeta_frontend, comando_selector
from validaciones import (
    validar_contacto,
    validar_dia_pago,
    validar_extension_planilla,
    validar_meses_atraso,
    nombre_seguro_archivo,
    nombre_visible_planilla,
)
from pagos import calcular_aviso_pago
from atraso import (
    meses_atraso as calcular_meses_atraso,
    pagado_hasta_desde_atraso,
    estado_pago,
    sumar_meses,
    ATRASO_MIN,
    ATRASO_MAX,
)

from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.responses import JSONResponse

from seguridad_red import ORIGENES_PERMITIDOS, HOSTS_PERMITIDOS, origen_permitido, leer_puerto

# Puerto del propio servidor cuando lo arranca lanzador.py (GESTOR_PUERTO); None en desarrollo
PUERTO_PROPIO = leer_puerto(os.environ.get("GESTOR_PUERTO"))

# Inicializar base de datos y crear tablas automáticamente
models.Base.metadata.create_all(bind=engine)

# Aplicar migraciones aditivas
aplicar_migraciones(engine, DB_PATH)

app = FastAPI(title="Gestor Inmobiliario API", version="1.0.0")

# Configurar directorio de uploads
BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = carpeta_datos() / "uploads"
PLANILLAS_DIR = UPLOAD_DIR / "planillas"

# Montar carpeta '/uploads' para servir imágenes de portada y contratos PDF
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# CORS restringido: solo orígenes locales, sin credenciales
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(ORIGENES_PERMITIDOS),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)

# Host de confianza: solo este equipo
app.add_middleware(TrustedHostMiddleware, allowed_hosts=list(HOSTS_PERMITIDOS))


@app.middleware("http")
async def verificar_origen(request, call_next):
    if not origen_permitido(request.headers.get("origin"), PUERTO_PROPIO):
        return JSONResponse(status_code=403, content={"detail": "Origen no permitido."})
    return await call_next(request)

def calcular_alerta(fecha_termino: date, fecha_ultimo_ipc: date) -> dict:
    """
    Calcula dinámicamente la alerta de una propiedad basándose en las reglas de negocio:
    - Rojo: Contrato vencido o vence en <= 7 días.
    - Amarillo: Contrato vence en <= 30 días.
    - Naranja: Han pasado >= 12 meses desde fecha_ultimo_ipc.
    - Verde: Todo al día.
    """
    hoy = date.today()
    dias_para_vencer = (fecha_termino - hoy).days

    # Calcular si han pasado 12 meses o más desde el último IPC
    # Usando cambio de año para precisión
    try:
        siguiente_ipc = fecha_ultimo_ipc.replace(year=fecha_ultimo_ipc.year + 1)
    except ValueError:
        # Maneja años bisiestos (29 de febrero)
        siguiente_ipc = fecha_ultimo_ipc.replace(year=fecha_ultimo_ipc.year + 1, day=28)

    ipc_vencido = hoy >= siguiente_ipc

    # Priorización de Alertas
    if dias_para_vencer <= 7:
        if dias_para_vencer < 0:
            motivo = f"Contrato vencido hace {-dias_para_vencer} días."
        else:
            motivo = f"Contrato vence en {dias_para_vencer} días."
        return {
            "color": "rojo",
            "motivo": motivo,
            "urgente": True
        }
    
    elif dias_para_vencer <= 30:
        return {
            "color": "amarillo",
            "motivo": f"Contrato vence en {dias_para_vencer} días.",
            "urgente": False
        }
    
    elif ipc_vencido:
        # Calcular los meses transcurridos de forma exacta para el motivo de la alerta
        meses_transcurridos = (hoy.year - fecha_ultimo_ipc.year) * 12 + hoy.month - fecha_ultimo_ipc.month
        if hoy.day < fecha_ultimo_ipc.day:
            meses_transcurridos -= 1
        return {
            "color": "naranja",
            "motivo": f"Han transcurrido {meses_transcurridos} meses desde la última actualización de IPC.",
            "urgente": False
        }
    
    else:
        return {
            "color": "verde",
            "motivo": "Contrato e IPC al día.",
            "urgente": False
        }

def guardar_archivo(archivo: UploadFile, subfolder: str) -> str:
    """
    Guarda un archivo de forma segura en una subcarpeta de UPLOAD_DIR
    generando un nombre único para evitar colisiones.
    """
    if not archivo or not archivo.filename:
        return None
    
    target_dir = UPLOAD_DIR / subfolder
    target_dir.mkdir(parents=True, exist_ok=True)
    
    ext = Path(archivo.filename).suffix
    unique_name = f"{uuid.uuid4()}{ext}"
    target_path = target_dir / unique_name
    
    try:
        with open(target_path, "wb") as buffer:
            shutil.copyfileobj(archivo.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al guardar el archivo {archivo.filename}: {str(e)}"
        )
    
    # Retorna la ruta relativa dentro del directorio uploads
    return f"{subfolder}/{unique_name}"

def parse_hoja_calculo(file_path: Path, sheet_name: Optional[str] = None) -> dict:
    """
    Lee y procesa un archivo Excel (.xlsx) o CSV para generar una vista previa estructurada.
    """
    if not file_path.exists():
        return {
            "configurado": True,
            "ruta": str(file_path),
            "nombre": nombre_visible_planilla(file_path.name),
            "tamano": None,
            "ultima_modificacion": None,
            "hojas": [],
            "hoja_activa": None,
            "encabezados": [],
            "filas": [],
            "total_filas": 0,
            "total_columnas": 0,
            "error": f"El archivo no existe en el disco: {file_path}",
        }
    
    stat = file_path.stat()
    size_bytes = stat.st_size
    if size_bytes < 1024:
        tamano_str = f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        tamano_str = f"{size_bytes / 1024:.1f} KB"
    else:
        tamano_str = f"{size_bytes / (1024 * 1024):.1f} MB"
        
    mtime_str = datetime.fromtimestamp(stat.st_mtime).strftime("%d/%m/%Y %H:%M")
    ext = file_path.suffix.lower()

    try:
        hojas = []
        hoja_activa = None
        encabezados = []
        filas = []
        total_filas = 0
        total_columnas = 0

        if ext in [".xlsx", ".xlsm", ".xltx", ".xltm"]:
            wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
            hojas = wb.sheetnames
            if not hojas:
                return {
                    "configurado": True,
                    "ruta": str(file_path),
                    "nombre": nombre_visible_planilla(file_path.name),
                    "tamano": tamano_str,
                    "ultima_modificacion": mtime_str,
                    "hojas": [],
                    "hoja_activa": None,
                    "encabezados": [],
                    "filas": [],
                    "total_filas": 0,
                    "total_columnas": 0,
                    "error": "El libro de Excel no contiene hojas visibles.",
                }
            
            hoja_activa = sheet_name if sheet_name and sheet_name in hojas else hojas[0]
            ws = wb[hoja_activa]
            
            raw_rows = []
            for row in ws.iter_rows(values_only=True):
                # Descartar filas vacías
                if any(cell is not None and str(cell).strip() != "" for cell in row):
                    clean_row = []
                    for cell in row:
                        if cell is None:
                            clean_row.append("")
                        elif isinstance(cell, (datetime, date)):
                            clean_row.append(cell.strftime("%d/%m/%Y"))
                        elif isinstance(cell, float):
                            clean_row.append(f"{cell:,.2f}" if cell % 1 != 0 else f"{int(cell):,}")
                        else:
                            clean_row.append(str(cell))
                    raw_rows.append(clean_row)
                    if len(raw_rows) >= 50:
                        break
            wb.close()

            if raw_rows:
                encabezados = raw_rows[0]
                while encabezados and encabezados[-1] == "":
                    encabezados.pop()
                num_cols = len(encabezados)
                total_columnas = num_cols
                for r in raw_rows[1:10]:
                    filas.append(r[:num_cols] + [""] * max(0, num_cols - len(r)))
                total_filas = max(0, len(raw_rows) - 1)

        elif ext == ".csv":
            hojas = ["Hoja Principal"]
            hoja_activa = "Hoja Principal"
            content = None
            for enc in ["utf-8-sig", "utf-8", "latin-1"]:
                try:
                    with open(file_path, "r", encoding=enc) as f:
                        content = f.read()
                    break
                except UnicodeDecodeError:
                    continue
            if content is None:
                raise Exception("No se pudo decodificar el archivo CSV con UTF-8 ni Latin-1.")
            
            first_line = content.splitlines()[0] if content.splitlines() else ""
            delimiter = ";" if first_line.count(";") > first_line.count(",") else ","
            reader = csv.reader(content.splitlines(), delimiter=delimiter)
            raw_rows = [r for r in reader if any(c.strip() != "" for c in r)]
            if raw_rows:
                encabezados = raw_rows[0]
                num_cols = len(encabezados)
                total_columnas = num_cols
                for r in raw_rows[1:10]:
                    filas.append(r[:num_cols] + [""] * max(0, num_cols - len(r)))
                total_filas = max(0, len(raw_rows) - 1)
        else:
            return {
                "configurado": True,
                "ruta": str(file_path),
                "nombre": nombre_visible_planilla(file_path.name),
                "tamano": tamano_str,
                "ultima_modificacion": mtime_str,
                "hojas": [],
                "hoja_activa": None,
                "encabezados": [],
                "filas": [],
                "total_filas": 0,
                "total_columnas": 0,
                "error": f"Formato '{ext}' no compatible. Por favor utiliza archivos .xlsx o .csv.",
            }

        return {
            "configurado": True,
            "ruta": str(file_path),
            "nombre": nombre_visible_planilla(file_path.name),
            "tamano": tamano_str,
            "ultima_modificacion": mtime_str,
            "hojas": hojas,
            "hoja_activa": hoja_activa,
            "encabezados": encabezados,
            "filas": filas,
            "total_filas": total_filas,
            "total_columnas": total_columnas,
            "error": None,
        }
    except Exception as e:
        return {
            "configurado": True,
            "ruta": str(file_path),
            "nombre": nombre_visible_planilla(file_path.name),
            "tamano": tamano_str,
            "ultima_modificacion": mtime_str,
            "hojas": [],
            "hoja_activa": None,
            "encabezados": [],
            "filas": [],
            "total_filas": 0,
            "total_columnas": 0,
            "error": f"Error al procesar la hoja de cálculo: {str(e)}",
        }

def _armar_respuesta(prop: models.Propiedad) -> schemas.PropiedadResponse:
    """Convierte el modelo en PropiedadResponse con alerta, próxima fecha de pago y aviso de cobro."""
    respuesta = schemas.PropiedadResponse.model_validate(prop)
    respuesta.alerta = schemas.AlertaInfo(**calcular_alerta(prop.fecha_termino, prop.fecha_ultimo_ipc))

    hoy = date.today()
    proxima, aviso = calcular_aviso_pago(prop.dia_pago, hoy)
    respuesta.proxima_fecha_pago = proxima

    # Calcular meses de atraso y estado de pago
    meses = calcular_meses_atraso(prop.pagado_hasta, prop.dia_pago, hoy)
    respuesta.meses_atraso = meses
    respuesta.pagado_hasta = prop.pagado_hasta
    respuesta.estado_pago = schemas.EstadoPago(**estado_pago(meses))

    # Si hay adelanto (meses < 0), no mostrar aviso de pago
    if meses is not None and meses < 0:
        respuesta.aviso_pago = None
    else:
        respuesta.aviso_pago = schemas.AvisoPago(**aviso) if aviso else None

    return respuesta

@app.get("/api/propiedades", response_model=List[schemas.PropiedadResponse])
def listar_propiedades(db: Session = Depends(get_db)):
    """
    Devuelve la lista de todas las propiedades calculando su alerta de forma dinámica.
    """
    propiedades = db.query(models.Propiedad).all()
    respuesta = []
    
    for prop in propiedades:
        respuesta.append(_armar_respuesta(prop))
        
    return respuesta

@app.post("/api/propiedades", response_model=schemas.PropiedadResponse, status_code=status.HTTP_201_CREATED)
def crear_propiedad(
    nombre: str = Form(...),
    fecha_inicio: str = Form(...),
    fecha_termino: str = Form(...),
    fecha_ultimo_ipc: str = Form(...),
    monto_arriendo: float = Form(...),
    carpeta_videos_local: Optional[str] = Form(None),
    foto_portada: Optional[UploadFile] = File(None),
    contrato_pdf: Optional[UploadFile] = File(None),
    arrendatario_nombre: Optional[str] = Form(None),
    arrendatario_telefono: Optional[str] = Form(None),
    arrendatario_email: Optional[str] = Form(None),
    dia_pago: Optional[str] = Form(None),
    meses_atraso: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Crea una nueva propiedad recibiendo Form data y archivos opcionales.
    """
    # Validar formato de fechas
    try:
        f_inicio = date.fromisoformat(fecha_inicio)
        f_termino = date.fromisoformat(fecha_termino)
        f_ultimo_ipc = date.fromisoformat(fecha_ultimo_ipc)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Formato de fecha inválido (use YYYY-MM-DD). Detalle: {str(e)}"
        )
    
    # Validar datos de contacto del arrendatario, día de pago y meses de atraso
    hoy = date.today()
    try:
        nom_arrend, tel_arrend, email_arrend = validar_contacto(
            arrendatario_nombre, arrendatario_telefono, arrendatario_email
        )
        dia_pago_valor = validar_dia_pago(dia_pago)
        meses_atraso_valor = validar_meses_atraso(meses_atraso)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Calcular pagado_hasta a partir del atraso
    pagado_hasta = pagado_hasta_desde_atraso(meses_atraso_valor, dia_pago_valor, hoy)

    # Guardar archivos físicamente
    foto_rel = None
    contrato_rel = None
    
    if foto_portada and foto_portada.filename:
        foto_rel = guardar_archivo(foto_portada, "portadas")
        
    if contrato_pdf and contrato_pdf.filename:
        contrato_rel = guardar_archivo(contrato_pdf, "contratos")

    # Crear registro en base de datos
    nueva_propiedad = models.Propiedad(
        nombre=nombre,
        fecha_inicio=f_inicio,
        fecha_termino=f_termino,
        fecha_ultimo_ipc=f_ultimo_ipc,
        monto_arriendo=monto_arriendo,
        carpeta_videos_local=carpeta_videos_local,
        foto_portada=foto_rel,
        contrato_pdf=contrato_rel,
        arrendatario_nombre=nom_arrend,
        arrendatario_telefono=tel_arrend,
        arrendatario_email=email_arrend,
        dia_pago=dia_pago_valor,
        pagado_hasta=pagado_hasta
    )
    
    db.add(nueva_propiedad)
    db.commit()
    db.refresh(nueva_propiedad)
    
    return _armar_respuesta(nueva_propiedad)

@app.delete("/api/propiedades/{id}", status_code=status.HTTP_200_OK)
def eliminar_propiedad(id: int, db: Session = Depends(get_db)):
    """
    Elimina una propiedad de la base de datos y borra físicamente sus archivos asociados.
    """
    propiedad = db.query(models.Propiedad).filter(models.Propiedad.id == id).first()
    if not propiedad:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró la propiedad con ID {id}"
        )
    
    # Eliminar archivos asociados del disco
    for file_rel_path in [propiedad.foto_portada, propiedad.contrato_pdf]:
        if file_rel_path:
            full_path = UPLOAD_DIR / file_rel_path
            if full_path.exists():
                try:
                    full_path.unlink()
                except Exception as e:
                    # Loggeamos el error pero no bloqueamos el borrado del registro principal
                    print(f"Error al eliminar archivo {full_path}: {e}")
                    
    # Eliminar de la base de datos
    db.delete(propiedad)
    db.commit()
    
    return {"message": f"Propiedad con ID {id} y archivos asociados eliminados exitosamente."}

@app.post("/api/propiedades/{id}/abrir-carpeta")
def abrir_carpeta_local(id: int, db: Session = Depends(get_db)):
    """
    Ejecuta subprocess.Popen con 'explorer' en Windows para abrir la ruta nativa local.
    """
    propiedad = db.query(models.Propiedad).filter(models.Propiedad.id == id).first()
    if not propiedad:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró la propiedad con ID {id}"
        )
        
    ruta = propiedad.carpeta_videos_local
    if not ruta:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La propiedad no tiene configurada ninguna ruta para la carpeta de videos local."
        )

    # Normalizar ruta (convierte separadores al estilo de Windows)
    ruta_normalizada = os.path.normpath(ruta)

    # Verificar que el directorio local existe
    if not os.path.exists(ruta_normalizada):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La ruta especificada no existe en el disco local: {ruta_normalizada}"
        )
        
    if not os.path.isdir(ruta_normalizada):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"La ruta especificada no es una carpeta/directorio: {ruta_normalizada}"
        )

    try:
        # Ejecuta 'explorer' en Windows para abrir la carpeta
        subprocess.Popen(["explorer", ruta_normalizada])
        return {"message": f"Se ha abierto la carpeta local: {ruta_normalizada}"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"No se pudo abrir el explorador de archivos. Detalle: {str(e)}"
        )

@app.put("/api/propiedades/{id}", response_model=schemas.PropiedadResponse)
def actualizar_propiedad(
    id: int,
    nombre: str = Form(...),
    fecha_inicio: str = Form(...),
    fecha_termino: str = Form(...),
    fecha_ultimo_ipc: str = Form(...),
    monto_arriendo: float = Form(...),
    carpeta_videos_local: Optional[str] = Form(None),
    foto_portada: Optional[UploadFile] = File(None),
    contrato_pdf: Optional[UploadFile] = File(None),
    eliminar_foto: bool = Form(False),
    eliminar_contrato: bool = Form(False),
    arrendatario_nombre: Optional[str] = Form(None),
    arrendatario_telefono: Optional[str] = Form(None),
    arrendatario_email: Optional[str] = Form(None),
    dia_pago: Optional[str] = Form(None),
    meses_atraso: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Actualiza los datos de una propiedad existente, permitiendo reemplazar o eliminar archivos adjuntos.
    """
    propiedad = db.query(models.Propiedad).filter(models.Propiedad.id == id).first()
    if not propiedad:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró la propiedad con ID {id}"
        )
    
    # Validar formato de fechas
    try:
        f_inicio = date.fromisoformat(fecha_inicio)
        f_termino = date.fromisoformat(fecha_termino)
        f_ultimo_ipc = date.fromisoformat(fecha_ultimo_ipc)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Formato de fecha inválido (use YYYY-MM-DD). Detalle: {str(e)}"
        )
    
    # Validar datos de contacto del arrendatario, día de pago y meses de atraso
    hoy = date.today()
    try:
        nom_arrend, tel_arrend, email_arrend = validar_contacto(
            arrendatario_nombre, arrendatario_telefono, arrendatario_email
        )
        dia_pago_valor = validar_dia_pago(dia_pago)
        meses_atraso_valor = validar_meses_atraso(meses_atraso)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    propiedad.nombre = nombre
    propiedad.fecha_inicio = f_inicio
    propiedad.fecha_termino = f_termino
    propiedad.fecha_ultimo_ipc = f_ultimo_ipc
    propiedad.monto_arriendo = monto_arriendo
    propiedad.carpeta_videos_local = carpeta_videos_local.strip() if carpeta_videos_local else None
    propiedad.arrendatario_nombre = nom_arrend
    propiedad.arrendatario_telefono = tel_arrend
    propiedad.arrendatario_email = email_arrend
    propiedad.dia_pago = dia_pago_valor

    # Recalcular pagado_hasta a partir del atraso (si no cambió el número, queda igual;
    # si cambió dia_pago, se conserva el atraso que ve el usuario)
    propiedad.pagado_hasta = pagado_hasta_desde_atraso(meses_atraso_valor, dia_pago_valor, hoy)

    # Manejar foto de portada
    if eliminar_foto and propiedad.foto_portada:
        old_file = UPLOAD_DIR / propiedad.foto_portada
        if old_file.exists():
            try:
                old_file.unlink()
            except Exception as e:
                print(f"Error al eliminar foto portada anterior: {e}")
        propiedad.foto_portada = None

    if foto_portada and foto_portada.filename:
        if propiedad.foto_portada:
            old_file = UPLOAD_DIR / propiedad.foto_portada
            if old_file.exists():
                try:
                    old_file.unlink()
                except Exception as e:
                    print(f"Error al eliminar foto portada anterior: {e}")
        propiedad.foto_portada = guardar_archivo(foto_portada, "portadas")

    # Manejar contrato PDF
    if eliminar_contrato and propiedad.contrato_pdf:
        old_file = UPLOAD_DIR / propiedad.contrato_pdf
        if old_file.exists():
            try:
                old_file.unlink()
            except Exception as e:
                print(f"Error al eliminar contrato anterior: {e}")
        propiedad.contrato_pdf = None

    if contrato_pdf and contrato_pdf.filename:
        if propiedad.contrato_pdf:
            old_file = UPLOAD_DIR / propiedad.contrato_pdf
            if old_file.exists():
                try:
                    old_file.unlink()
                except Exception as e:
                    print(f"Error al eliminar contrato anterior: {e}")
        propiedad.contrato_pdf = guardar_archivo(contrato_pdf, "contratos")

    db.commit()
    db.refresh(propiedad)

    return _armar_respuesta(propiedad)


@app.post("/api/propiedades/{id}/registrar-pago", response_model=schemas.PropiedadResponse)
def registrar_pago(id: int, cantidad: str = Form("1"), db: Session = Depends(get_db)):
    """
    Registra un pago (cantidad=1) o lo deshace (cantidad=-1).
    Avanza o retrocede pagado_hasta un mes y devuelve la propiedad actualizada.
    """
    propiedad = db.query(models.Propiedad).filter(models.Propiedad.id == id).first()
    if not propiedad:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró la propiedad con ID {id}"
        )

    if cantidad not in ("1", "-1"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La cantidad debe ser 1 o -1."
        )

    # Verificar que pagado_hasta y dia_pago estén configurados y sean válidos
    if propiedad.pagado_hasta is None or propiedad.dia_pago is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Primero registra el estado de pago en Editar."
        )
    if calcular_meses_atraso(propiedad.pagado_hasta, propiedad.dia_pago, date.today()) is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Primero registra el estado de pago en Editar."
        )

    # Calcular el nuevo atraso para verificar límites: pagar (+1) avanza pagado_hasta y RESTA un mes de atraso
    cantidad_int = int(cantidad)
    nuevo_atraso = calcular_meses_atraso(propiedad.pagado_hasta, propiedad.dia_pago, date.today()) - cantidad_int

    if cantidad_int == 1 and nuevo_atraso < ATRASO_MIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se puede registrar: el adelanto máximo es de 12 meses."
        )
    if cantidad_int == -1 and nuevo_atraso > ATRASO_MAX:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No se puede deshacer: el atraso máximo es de 120 meses."
        )

    propiedad.pagado_hasta = sumar_meses(propiedad.pagado_hasta, cantidad_int)
    db.commit()
    db.refresh(propiedad)

    return _armar_respuesta(propiedad)


# ==========================================
# ENDPOINTS HOJA DE CÁLCULO / EXCEL
# ==========================================

@app.get("/api/hoja-calculo", response_model=schemas.HojaCalculoInfo)
def obtener_hoja_calculo(hoja: Optional[str] = None, db: Session = Depends(get_db)):
    """
    Retorna la información y vista previa de la hoja de cálculo configurada.
    """
    config_ruta = db.query(models.Configuracion).filter(models.Configuracion.clave == "hoja_calculo_ruta").first()
    if not config_ruta or not config_ruta.valor:
        return schemas.HojaCalculoInfo(configurado=False)
    
    file_path = Path(config_ruta.valor)
    datos = parse_hoja_calculo(file_path, sheet_name=hoja)
    return schemas.HojaCalculoInfo(**datos)

@app.post("/api/hoja-calculo", response_model=schemas.HojaCalculoInfo)
def guardar_hoja_calculo(
    ruta_local: Optional[str] = Form(None),
    archivo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    """
    Vincula una hoja de cálculo mediante ruta local o subiendo un archivo Excel/CSV.
    """
    path_a_guardar = None

    if archivo and archivo.filename:
        try:
            nombre = nombre_seguro_archivo(archivo.filename)
            validar_extension_planilla(nombre)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        unique_name = f"{uuid.uuid4()}_{nombre}"
        target_path = PLANILLAS_DIR / unique_name
        try:
            with open(target_path, "wb") as buffer:
                shutil.copyfileobj(archivo.file, buffer)
            path_a_guardar = str(target_path.resolve())
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error al guardar el archivo: {str(e)}"
            )

    elif ruta_local and ruta_local.strip():
        ruta_clean = os.path.normpath(ruta_local.strip().strip('"').strip("'"))
        if not os.path.exists(ruta_clean):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"La ruta no existe en el disco local: {ruta_clean}"
            )
        if not os.path.isfile(ruta_clean):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"La ruta especificada no es un archivo: {ruta_clean}"
            )
        try:
            validar_extension_planilla(ruta_clean)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e)
            )
        path_a_guardar = ruta_clean
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Debes especificar una ruta local de archivo o subir un archivo Excel/CSV."
        )

    # Guardar en base de datos
    config_entry = db.query(models.Configuracion).filter(models.Configuracion.clave == "hoja_calculo_ruta").first()
    if not config_entry:
        config_entry = models.Configuracion(clave="hoja_calculo_ruta", valor=path_a_guardar)
        db.add(config_entry)
    else:
        config_entry.valor = path_a_guardar
    
    db.commit()

    datos = parse_hoja_calculo(Path(path_a_guardar))
    return schemas.HojaCalculoInfo(**datos)

@app.delete("/api/hoja-calculo")
def desvincular_hoja_calculo(db: Session = Depends(get_db)):
    """
    Desvincula la hoja de cálculo configurada.
    """
    config_entry = db.query(models.Configuracion).filter(models.Configuracion.clave == "hoja_calculo_ruta").first()
    if config_entry:
        db.delete(config_entry)
        db.commit()
    return {"message": "Hoja de cálculo desvinculada exitosamente."}

@app.post("/api/hoja-calculo/abrir")
def abrir_hoja_calculo_local(db: Session = Depends(get_db)):
    """
    Abre la hoja de cálculo en Windows con el programa predeterminado (Excel / LibreOffice Calc).
    """
    config_entry = db.query(models.Configuracion).filter(models.Configuracion.clave == "hoja_calculo_ruta").first()
    if not config_entry or not config_entry.valor:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No hay ninguna hoja de cálculo configurada actualmente."
        )

    ruta = os.path.normpath(config_entry.valor)
    try:
        validar_extension_planilla(ruta)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    if not os.path.isfile(ruta):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El archivo no existe en el disco local: {ruta}"
        )

    try:
        os.startfile(ruta)
        return {"message": f"Se ha abierto la hoja de cálculo: {os.path.basename(ruta)}"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"No se pudo abrir el archivo en el sistema. Detalle: {str(e)}"
        )

@app.post("/api/seleccionar-carpeta")
def seleccionar_carpeta_endpoint(
    ruta_inicial: Optional[str] = Form(None),
):
    """
    Ejecuta el script selector_carpeta.py para abrir el diálogo nativo
    de selección de carpeta en Windows.
    """
    # Crear un archivo temporal para recibir el JSON
    fd, archivo = tempfile.mkstemp(suffix=".json")
    os.close(fd)  # Cerrar el descriptor, el archivo ya existe
    
    try:
        comando = comando_selector(ruta_inicial or "", Path(archivo))
        result = subprocess.run(
            comando,
            capture_output=True,
            text=True,
            timeout=600
        )
        
        if result.returncode != 0:
            print(f"Error en selector_carpeta.py: {result.stderr}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Error al abrir el selector de carpetas"
            )
        
        # Leer el JSON del archivo de salida
        try:
            with open(archivo, "r", encoding="utf-8") as f:
                contenido = f.read().strip()
            if not contenido:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Respuesta inesperada del selector de carpetas"
                )
            data = json.loads(contenido)
            return {"ruta": data.get("ruta")}
        except json.JSONDecodeError as e:
            print(f"Error al parsear JSON: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Respuesta inesperada del selector de carpetas"
            )
            
    except subprocess.TimeoutExpired:
        # 504 y no 408: algunos navegadores reintentan automáticamente ante un 408,
        # lo que volvería a abrir el diálogo.
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Tiempo de espera agotado al seleccionar la carpeta"
        )
    except OSError as e:
        print(f"No se pudo ejecutar selector_carpeta.py: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error al abrir el selector de carpetas"
        )
    finally:
        # Borrar el archivo temporal, sin fallar si no existe
        try:
            os.unlink(archivo)
        except FileNotFoundError:
            pass


@app.post("/api/latido")
def latido():
    """Endpoint de latido de actividad para detección de inactividad."""
    from arranque import ACTIVIDAD
    ACTIVIDAD.registrar()
    return {"ok": True, "app": "GestorInmobiliario"}


# Frontend compilado (solo si existe frontend/dist o la app está empaquetada)
FRONTEND_DIR = carpeta_frontend()
if FRONTEND_DIR is not None:
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")

