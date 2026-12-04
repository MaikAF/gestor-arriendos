# Análisis de Software — Gestor de Arriendos

Documento de arquitectura para desarrolladores y agentes. Permite entender el sistema y saber qué archivo tocar sin recorrer todo el repositorio.

## 1. Resumen de arquitectura

**Versión instalada (Tarea 10):** `GestorInmobiliario.exe` (PyInstaller, modo carpeta) ejecuta `lanzador.py`. Elige un puerto libre, arranca uvicorn en el mismo proceso, sirve la API, `/uploads` y el frontend compilado en el mismo origen `http://127.0.0.1:<puerto>/`, y abre el navegador. Se apaga solo cuando la pestaña deja de enviar `POST /api/latido`. Los datos van a `%LOCALAPPDATA%\GestorInmobiliario` (`rutas.py`). En desarrollo, todo sigue como en el diagrama de abajo.

```
frontend (React + Vite + Tailwind, puerto 3000)
        ⇄  HTTP/JSON + FormData
backend (FastAPI + SQLAlchemy, puerto 8000)
        ⇄  SQLite (backend/arriendos.db)
        ⇄  archivos en backend/uploads/{portadas, contratos, planillas}
        ⇄  hoja de cálculo Excel/CSV local (ruta guardada en tabla configuraciones)
```

Capas:
- **Frontend**: consume la API REST mediante `src/services/api.js`, renderiza tarjetas, modales y vista previa de planilla.
- **Backend**: FastAPI expone endpoints REST, gestiona la base de datos SQLite, guarda archivos subidos, calcula alertas de contrato/IPC y puede abrir carpetas y archivos en Windows localmente.
- **Almacenamiento**: `arriendos.db` para propiedades y configuración; `uploads/` para imágenes de portada, contratos PDF y planillas subidas.

## 2. Stack y versiones

| Capa | Tecnología | Versión | Fuente |
|------|-----------|---------|--------|
| Backend | FastAPI | 0.112.0 | `backend/requirements.txt` |
| Servidor ASGI | uvicorn | 0.30.6 | `backend/requirements.txt` |
| ORM | SQLAlchemy | 2.0.32 | `backend/requirements.txt` |
| Validación | Pydantic | 2.8.2 | `backend/requirements.txt` |
| Multipart (FormData) | python-multipart | 0.0.9 | `backend/requirements.txt` |
| Excel | openpyxl | 3.1.5 | `backend/requirements.txt` |
| Imágenes | Pillow | 12.3.0 | `backend/requirements.txt` |
| Base de datos | SQLite | integrada | `backend/database.py` |
| Frontend | React | ^18.3.1 | `frontend/package.json` |
| Build tool | Vite | ^6.1.0 | `frontend/package.json` |
| CSS | Tailwind CSS | ^3.4.17 | `frontend/package.json` |
| Íconos | lucide-react | ^0.475.0 | `frontend/package.json` |

## 3. Tabla archivo → responsabilidad

### Backend (`backend/`)

| Archivo | Responsabilidad |
|---------|-----------------|
| `main.py` | App FastAPI (~650 líneas): endpoints REST, cálculo de alertas (`calcular_alerta`), guardado de archivos (`guardar_archivo`), parseo de hoja de cálculo (`parse_hoja_calculo`), montado estático `/uploads`, CORS. |
| `models.py` | Modelos SQLAlchemy: `Propiedad` (tabla `propiedades`) y `Configuracion` (tabla `configuraciones`). |
| `schemas.py` | Esquemas Pydantic: `AlertaInfo`, `PropiedadBase`/`PropiedadCreate`/`PropiedadResponse`, `HojaCalculoInfo`. |
| `database.py` | Engine SQLite (`arriendos.db` en `rutas.preparar_carpeta_datos()`), `SessionLocal`, `Base`, dependencia `get_db`. |
| `rutas.py` | Módulo puro de rutas. `carpeta_datos()`: `GESTOR_DATA_DIR` si está definida; si no, `%LOCALAPPDATA%\GestorInmobiliario` empaquetado o `backend/` en desarrollo. `preparar_carpeta_datos()` la crea con `uploads/{contratos,portadas,planillas}`. `carpeta_frontend()`: `_MEIPASS/frontend_dist` empaquetado, o `frontend/dist`; `None` si no hay `index.html`. `comando_selector()` arma el subproceso de "Examinar" (`exe --seleccionar-carpeta` o `python selector_carpeta.py`, más `--salida <json>`). Tests en `test_rutas.py`. |
| `arranque.py` | Módulo puro del lanzador: `RegistroActividad` y `ACTIVIDAD` (último latido, thread-safe), `debe_cerrar()` (180 s sin ningún latido o 150 s desde el último), `puerto_libre()`, `leer_instancia`/`escribir_instancia` (`instancia.json`) e `instancia_responde()`. Tests en `test_arranque.py`. |
| `lanzador.py` | Punto de entrada del `.exe`. Con `--seleccionar-carpeta` solo ejecuta el selector. Si no: redirige stdout/stderr a `gestor.log` (en un `.exe` sin consola son `None`), aplica la instancia única, pone el puerto libre en `GESTOR_PUERTO`, importa `main` y corre `uvicorn.Server` en el hilo principal. Un hilo `vigilar` abre el navegador y apaga el servidor por inactividad. |
| `requirements-build.txt` | `requirements.txt` + PyInstaller (solo para `build.bat`). |
| `selector_carpeta.py` | Script independiente (solo stdlib + tkinter): abre `filedialog.askdirectory` al frente (`-topmost`, más `lift()` y `focus_force()` sobre la raíz oculta) y escribe `{"ruta": ...}` en stdout. `normalizar_ruta_inicial()` valida la carpeta inicial; si no hay una válida, `ruta_por_defecto()` usa el Escritorio (`Desktop`, `OneDrive\Desktop`, `OneDrive\Escritorio` o `Escritorio`, y si no, la carpeta del usuario). Lo invoca `POST /api/seleccionar-carpeta`. |
| `migraciones.py` | Migraciones aditivas al arrancar (`aplicar_migraciones(engine, DB_PATH)`, llamado en `main.py` tras `create_all`): detecta columnas faltantes de `COLUMNAS_ADITIVAS`, respalda la BD (`arriendos.backup-<fecha>.db`, ignorado en git) y ejecuta solo `ALTER TABLE ADD COLUMN` en una transacción. Idempotente. |
| `validaciones.py` | `validar_contacto(nombre, telefono, email)`: normaliza y valida el contacto del arrendatario; lanza `ValueError` con mensaje en español (la API lo convierte en 400). | También `validar_dia_pago(valor)` → entero 1..31 (solo dígitos ASCII) y `validar_meses_atraso(valor)` → entero -12..120 (regex `^-?[0-9]{1,3}$`). `nombre_seguro_archivo(nombre)` deja solo el último componente del nombre de un archivo subido (anti *path traversal*; `ValueError` si queda vacío, `.` o `..`). `nombre_visible_planilla(nombre)` quita el prefijo `<uuid>_` con que se guardan las planillas subidas.
| `seguridad_red.py` | Módulo puro: `ORIGENES_PERMITIDOS`, `HOSTS_PERMITIDOS` y `origen_permitido(origin)`. Si no hay `Origin`, devuelve `True`; si lo hay, exige que coincida exactamente con la lista. Lo usan el CORS, `TrustedHostMiddleware` y el middleware `verificar_origen` de `main.py`. Tests en `test_seguridad_red.py`. |
| `pagos.py` | `proxima_fecha_pago(dia, hoy)` (ajusta al último día del mes y pasa al mes siguiente si ya pasó) y `calcular_aviso_pago(dia, hoy)` → `(fecha, {dias_restantes, mensaje} | None)`, con aviso si faltan 0 a `AVISO_PAGO_DIAS` (5) días. Tests en `test_pagos.py`. |
| `atraso.py` | Módulo puro del control de atraso. Guarda el último mes pagado, `pagado_hasta = "YYYY-MM"`, y calcula el resto con `hoy` como parámetro:<br>• `ultimo_periodo_vencido(dia, hoy)`: el mes más reciente cuyo cobro es *estrictamente* anterior a hoy;<br>• `meses_atraso(pagado_hasta, dia, hoy)`: negativo si pagó por adelantado, `None` si falta un dato;<br>• `pagado_hasta_desde_atraso(n, dia, hoy)`, `sumar_meses` y `diferencia_meses`;<br>• `estado_pago(meses)` → `{codigo: sin_registrar|al_dia|atrasado|adelantado, mensaje}`.<br>El rango es de `ATRASO_MIN` (-12) a `ATRASO_MAX` (120). Tests en `test_atraso.py`. |
| `test_migraciones.py`, `test_validaciones.py` | Tests `unittest` con BDs temporales (nunca importan `main`, que migraría la BD real). Ejecutar todos: `cd backend && python -m unittest test_validaciones test_migraciones test_selector_carpeta -v`. |
| `test_selector_carpeta.py` | Tests `unittest` de `normalizar_ruta_inicial` (`cd backend && python -m unittest test_selector_carpeta -v`). No abren el diálogo. |
| `requirements.txt` | Dependencias de Python con versiones fijadas. |
| `arriendos.db` | Base de datos SQLite (datos personales: no volcar en este documento). |
| `uploads/` | Carpeta de almacenamiento de archivos subidos: `portadas/`, `contratos/`, `planillas/`. |

### Frontend (`frontend/src/`)

| Archivo | Responsabilidad |
|---------|-----------------|
| `main.jsx` | Punto de entrada React; monta `<App />` en `#root` con `ReactDOM.createRoot`. |
| `App.jsx` | Componente principal: estado de propiedades, carga de datos, filtros (todos / atención), búsqueda, métricas (total, alertas, recaudación), vista previa de planilla y orchestración de modales. `handleRegistrarPago(property, cantidad)` llama a `registrarPago`, reemplaza la propiedad en el estado y muestra el toast "💰 Pago registrado" con "Deshacer" (8 s), o "Pago deshecho". |
| `index.css` | Tailwind directives (`@tailwind base/components/utilities`) y estilos custom (scrollbar, animaciones). |
| `components/Header.jsx` | Barra superior tipo kiosco: logo, fecha, pestañas de filtro, botón refrescar, botón nueva propiedad. |
| `components/PropertyCard.jsx` | Tarjeta de propiedad en grid: semáforo de alerta, foto de portada, monto, fechas, indicador de contrato/carpeta local. **Estado de pago:**<br>• contador de color según `estado_pago.codigo`: número de meses si está atrasado, ✓ si está al día, +N si está adelantado, gris si no hay registro;<br>• botón "Renta pagada": hace `stopPropagation`, se deshabilita sin registro y tiene un cooldown de 1,5 s;<br>• llama a `onRegistrarPago(property, 1)` y, si tiene éxito, anima con `animate-pago-card`, `-pop` y `-flotante` (keyframes en `tailwind.config.js`; con `prefers-reduced-motion`, `index.css` quita el movimiento). | Muestra el nombre del arrendatario si existe. Badge 💰 con `aviso_pago.mensaje` (ámbar, o rojo si es hoy) o "Cobro: día N".
| `components/PropertyModal.jsx` | Ficha detalle de propiedad: fechas, monto, visor de portada y PDF contrato, botón abrir carpeta en PC, eliminar y editar. | Incluye el bloque "👤 Arrendatario" (nombre o "Sin registrar", con enlaces `tel:` y `mailto:`). Bloque "💰 Pago mensual" (día, próximo cobro y aviso).
| `components/NewPropertyModal.jsx` | Formulario para crear propiedad: nombre, monto, 3 fechas, carpeta local, foto de portada, contrato PDF. Llama a `createPropiedad`. |
| `components/EditPropertyModal.jsx` | Formulario para editar propiedad: mismos campos + opciones eliminar foto/contrato. Llama a `updatePropiedad`. |
| `components/FolderPicker.jsx` | Campo de ruta de carpeta editable + botón "📂 Examinar…" que llama a `seleccionarCarpeta`. Props: `name`, `value`, `onChange`, `placeholder`, `inputClassName` (reemplaza las clases por defecto), `icon`, `onError`. Usado en los modales de crear y editar. |
| `components/SpreadsheetPreview.jsx` | Vista previa de hoja de cálculo vinculada: tabla de encabezados/filas, botón abrir en PC, cambiar/desvincular. |
| `components/SpreadsheetModal.jsx` | Modal para vincular hoja de cálculo por ruta local o subiendo archivo .xlsx/.csv. Llama a `saveHojaCalculo`. |
| `components/DateInput.jsx` | Campo de fecha controlado: muestra y acepta dd/mm/aaaa (máscara), emite ISO `YYYY-MM-DD` u `''` y tiene un botón 📅 que abre el selector nativo de un `<input type="date">` oculto. Usado en `NewPropertyModal` y `EditPropertyModal`. El prop `variant` (`'new'` por defecto, o `'edit'`) elige el estilo del input para que coincida con los demás campos de cada modal. |
| `components/AtrasoInput.jsx` | Campo controlado "Estado de pago (meses de atraso)":<br>• botones − y +, limitados a -12..120;<br>• un input que acepta `-` y hasta 3 dígitos;<br>• el atajo "Está al día" (pone `'0'`);<br>• una etiqueta en vivo (🟢, 🔴 o 🔵) y el error de `validarMesesAtraso`.<br>Props: `value` (string), `onChange(string)` y `size` (`'md'` para crear, `'sm'` para editar). Se usa en `NewPropertyModal` (valor inicial `'0'`) y en `EditPropertyModal` (precarga `meses_atraso`, con una nota ámbar si es `null`). |
| `components/Toast.jsx` | Notificaciones temporales (éxito, error, advertencia, info). Opcionales: `duration` en ms (por defecto 4000) y `action {label, onClick}`, que muestra un botón, por ejemplo "Deshacer". |
| `services/api.js` | Capa de consumo de API: `fetchPropiedades`, `createPropiedad`, `deletePropiedad`, `openLocalFolder`, `getMediaUrl`, `updatePropiedad`, `fetchHojaCalculo`, `saveHojaCalculo`, `deleteHojaCalculo`, `openHojaCalculo`, `registrarPago(id, cantidad=1)`. En producción `API_BASE_URL` es `''` (mismo origen); en desarrollo, `VITE_API_URL` o `http://localhost:8000`. `enviarLatido()` hace `POST /api/latido` y nunca lanza errores. |
| `utils/formatters.js` | Formateo de moneda (`formatCurrency`, CLP es-CL), fechas dd/mm/aaaa (`formatDate`, `isoToDisplay`, `displayToIso`, `maskDateInput`) y estilos de semáforo (`getAlertStyle`). |
| `utils/formatters.test.mjs` | Tests unitarios de `formatters.js` con `node:test`, sin dependencias: `node --test src/utils/formatters.test.mjs` desde `frontend/`. |
| `utils/atencion.js` | `requiereAtencion(propiedad)`: `true` si la alerta es roja, amarilla, naranja o urgente, o si `meses_atraso > 0`. La usa `App.jsx` para la pestaña "Requieren Atención", su contador y la tarjeta "Requieren Acción". Tests en `utils/atencion.test.mjs`. |
| `utils/validaciones.js` | `validarContacto({nombre, telefono, email})`: replica en el cliente las reglas y mensajes de `backend/validaciones.py` (devuelve `null` o el mensaje). Usado en los modales de crear y editar. | También `validarDiaPago(valor)` y `validarMesesAtraso(valor)`.
| `utils/validaciones.test.mjs` | Tests `node:test` de `validarContacto`. |

### Scripts de la raíz

| Archivo | Responsabilidad |
|---------|-----------------|
| `start-all.bat` | Inicia backend y frontend en terminales independientes (`start` a `start-backend.bat` y `start-frontend.bat`). |
| `start-app.bat` | Lanzador: verifica puertos 8000 y 3000 con `netstat`, inicia los que faltan y abre el navegador en `http://localhost:3000`. |
| `start-backend.bat` | Entra a `backend/`, activa `venv\Scripts\activate.bat` y ejecuta `uvicorn main:app --host 127.0.0.1 --port 8000` (solo accesible desde este PC). Si falta `venv\Scripts\activate.bat`, avisa que hay que ejecutar `install.bat` y sale con código 1. |
| `start-backend-dev.bat` | Igual que `start-backend.bat`, pero con `--reload` (desarrollo). |
| `install.bat` | Instalación desde cero: comprueba `py -3.12`, crea o reutiliza `backend\venv`, instala `requirements.txt`, comprueba `npm` y ejecuta `call npm install` en `frontend/`. Se detiene con `Error en el paso: ...` si algo falla. |
| `start-frontend.bat` | Entra a `frontend/` y ejecuta `npm run dev` (Vite, puerto 3000). Si falta `node_modules`, avisa que hay que ejecutar `install.bat` y sale con código 1. |
| `build.bat` | Genera el instalador: `pip install -r backend/requirements-build.txt`, `npm run build`, PyInstaller con `packaging/gestor.spec` (onedir, sin consola, sin UPX, `frontend/dist` como `frontend_dist`) genera `THIRD_PARTY_LICENSES.txt` con `packaging/licencias_terceros.py` (solo stdlib: licencias de Python, Tcl/Tk, el cierre de dependencias de `requirements.txt` y las dependencias de producción del frontend) e Inno Setup con `packaging/instalador.iss` (copia `LICENSE.txt` y `THIRD_PARTY_LICENSES.txt` a `{app}`, `AppId` fijo, `PrivilegesRequired=lowest`, en español; los datos de `%LOCALAPPDATA%\GestorInmobiliario` se conservan al desinstalar). Salida: `packaging/Output/`. |
| `create-shortcut.ps1` | PowerShell: crea acceso directo "Gestor Inmobiliario.lnk" en el escritorio y en la raíz del proyecto, con ícono `multimedia/icon.ico`. La ruta del proyecto es `$PSScriptRoot` (la carpeta del script), o la carpeta actual si se pega en una consola. El `.lnk` está en `.gitignore`. |

## 4. Modelo de datos

Desde `backend/models.py` y `backend/schemas.py`.

### Tabla `propiedades` (modelo `Propiedad`)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | Integer (PK, autoincrement) | No | Identificador de la propiedad. |
| `nombre` | String | No | Nombre/identificador de la propiedad. |
| `foto_portada` | String | Sí | Ruta relativa dentro de `uploads/` (ej. `portadas/<uuid>.jpg`). |
| `contrato_pdf` | String | Sí | Ruta relativa dentro de `uploads/` (ej. `contratos/<uuid>.pdf`). |
| `fecha_inicio` | Date | No | Fecha de inicio del contrato. |
| `fecha_termino` | Date | No | Fecha de término del contrato (usada para alerta de vencimiento). |
| `fecha_ultimo_ipc` | Date | No | Fecha del último reajuste IPC (usada para alerta de IPC). |
| `monto_arriendo` | Float | No | Canon de arriendo mensual. |
| `carpeta_videos_local` | String | Sí | Ruta absoluta de Windows a la carpeta local de videos/evidencias. |
| `arrendatario_nombre` | String | Sí* | Nombre del arrendatario. *Obligatorio en la API (crear y editar); `NULL` solo en filas anteriores a la migración. |
| `arrendatario_telefono` | String | Sí | Teléfono opcional (`^[0-9+()\-\s]{6,30}$`). |
| `arrendatario_email` | String | Sí | Correo opcional (≤254, formato `a@b.c`). |
| `dia_pago` | Integer | Sí* | Día del mes (1–31) en que se cobra. *Obligatorio en la API; `NULL` solo en filas anteriores a la migración. |
| `pagado_hasta` | String | Sí | Último mes cubierto, `"YYYY-MM"`. El atraso se calcula a partir de este campo y no se guarda. `NULL` → `sin_registrar` (propiedades anteriores a la Tarea 7). |

### Tabla `configuraciones` (modelo `Configuracion`)

| Campo | Tipo | Nulo | Descripción |
|-------|------|------|-------------|
| `id` | Integer (PK, autoincrement) | No | Identificador de configuración. |
| `clave` | String (unique, index) | No | Clave de configuración (ej. `"hoja_calculo_ruta"`). |
| `valor` | String | Sí | Valor de configuración (ej. ruta del archivo Excel/CSV). |

### Esquemas de respuesta (Pydantic, `schemas.py`)

- `AlertaInfo`: `color` (rojo/amarillo/naranja/verde), `motivo`, `urgente` (bool).
- `PropiedadResponse`: campos de `PropiedadBase` + `id`, `foto_portada`, `contrato_pdf`, `alerta` (`AlertaInfo` opcional), `proxima_fecha_pago` (date) y `aviso_pago` (`AvisoPago {dias_restantes, mensaje}`, solo si faltan 0 a 5 días y el próximo cobro no está pagado por adelantado), `pagado_hasta`, `meses_atraso` (int o null) y `estado_pago` (`EstadoPago {codigo, mensaje}`). Se arma con `_armar_respuesta()` en `main.py`.
- `HojaCalculoInfo`: `configurado`, `ruta`, `nombre`, `tamano`, `ultima_modificacion`, `hojas`, `hoja_activa`, `encabezados`, `filas`, `total_filas`, `total_columnas`, `error`.

## 5. Endpoints (desde `backend/main.py`)

Además de la API, si existe el frontend compilado (`rutas.carpeta_frontend()`), `main.py` lo monta en `/` con `StaticFiles(html=True)` al final del archivo, después de todas las rutas.

Para ubicar cada endpoint en el código, usa `grep -nE "@app\.(get|post|put|delete|patch)" backend/main.py`. Los números de línea no se listan aquí porque cambian con cada edición.

| Método | Ruta | Propósito | Entrada | Salida |
|--------|------|-----------|---------|--------|
| GET | `/api/propiedades` | Lista todas las propiedades con alerta calculada dinámicamente. | — (sesión BD vía `Depends(get_db)`). | `List[PropiedadResponse]` |
| POST | `/api/propiedades` | Crea una propiedad. | Form: `nombre`, `fecha_inicio`, `fecha_termino`, `fecha_ultimo_ipc` (YYYY-MM-DD), `monto_arriendo`, `carpeta_videos_local` (opcional), `arrendatario_nombre` (**obligatorio**, validado por `validar_contacto` → 400), `arrendatario_telefono` y `arrendatario_email` (opcionales, validados), `dia_pago` (**obligatorio**, 1–31), `meses_atraso` (**obligatorio**, -12..120; se convierte en `pagado_hasta`), `foto_portada` (file opcional), `contrato_pdf` (file opcional). | `PropiedadResponse` (201) |
| DELETE | `/api/propiedades/{id}` | Elimina propiedad y sus archivos asociados del disco. | Path: `id`. | `{"message": ...}` |
| POST | `/api/propiedades/{id}/abrir-carpeta` | Abre la carpeta local de videos en el explorador de Windows. | Path: `id`. | `{"message": ...}` |
| PUT | `/api/propiedades/{id}` | Actualiza una propiedad (puede reemplazar/eliminar archivos adjuntos). | Path: `id`; Form: igual a crear (el nombre del arrendatario también es obligatorio; teléfono y correo vacíos → `null`) + `eliminar_foto`, `eliminar_contrato`. | `PropiedadResponse` |
| GET | `/api/hoja-calculo` | Devuelve info y vista previa de la hoja de cálculo vinculada. | Query: `hoja` (opcional, nombre de pestaña). | `HojaCalculoInfo` |
| POST | `/api/hoja-calculo` | Vincula una hoja de cálculo por ruta local o subiendo archivo. | Form: `ruta_local` (opcional; archivo existente `.xlsx`/`.xlsm`/`.csv`, validado con `validar_extension_planilla`) o `archivo` (file .xlsx/.xlsm/.csv; el nombre se limpia con `nombre_seguro_archivo` y se guarda como `<uuid>_<nombre>`; 400 si el nombre o la extensión no son válidos). El campo `nombre` de la respuesta va sin el prefijo UUID. | `HojaCalculoInfo` |
| DELETE | `/api/hoja-calculo` | Desvincula la hoja de cálculo configurada. | — | `{"message": ...}` |
| POST | `/api/hoja-calculo/abrir` | Abre la hoja de cálculo en el programa predeterminado de Windows (Excel). | — | `{"message": ...}` |
| POST | `/api/propiedades/{id}/registrar-pago` | Botón "Renta pagada" (`cantidad=1`: avanza `pagado_hasta` un mes) o "Deshacer" (`cantidad=-1`). | Path: `id`; Form: `cantidad` (`"1"` o `"-1"`, por defecto `"1"`). Responde 400 con otra cantidad o si se sale de -12..120, 404 si no existe la propiedad y 409 si no tiene estado de pago registrado. | `PropiedadResponse` |
| POST | `/api/latido` | La pestaña abierta avisa que sigue en uso (cada 20 s, `enviarLatido` en `App.jsx`). El lanzador apaga el servidor cuando dejan de llegar. | — | `{"ok": true, "app": "GestorInmobiliario"}` |
| POST | `/api/seleccionar-carpeta` | Abre el diálogo nativo "Seleccionar carpeta" de Windows en un subproceso (`rutas.comando_selector`: `selector_carpeta.py` en desarrollo o `GestorInmobiliario.exe --seleccionar-carpeta` empaquetado; el JSON vuelve por un archivo temporal `--salida`) y devuelve la carpeta elegida. Bloquea hasta que el usuario elige o cancela (timeout 600 s → 504). | Form: `ruta_inicial` (carpeta inicial; el frontend lo envía siempre, vacío si no hay ruta, porque un multipart sin campos da 400 "There was an error parsing the body"). Sin ruta válida, el diálogo abre en el Escritorio. | `{"ruta": str | null}` |

## 6. Flujos principales

Cada flujo indica: **Componente → función de `api.js` → endpoint → modelo**.

### 6.1 Crear propiedad
`NewPropertyModal` (formulario nombre, monto, 3 fechas, carpeta local, foto de portada, contrato PDF) → `createPropiedad(formData)` → `POST /api/propiedades` → `models.Propiedad` insertado con `db.commit()`; archivos guardados por `guardar_archivo` en `uploads/portadas/` y `uploads/contratos/`.

### 6.2 Editar propiedad
`EditPropertyModal` → `updatePropiedad(id, formData)` → `PUT /api/propiedades/{id}` → actualiza `models.Propiedad` existente; soporte para `eliminar_foto` / `eliminar_contrato` que borra el archivo físico antes de sobrescribir.

### 6.3 Eliminar propiedad
`PropertyModal` → `deletePropiedad(id)` → `DELETE /api/propiedades/{id}` → borra físicamente `foto_portada` y `contrato_pdf` si existen, luego elimina el registro de la base de datos.

### 6.4 Subir portada y contrato
Ambos flujos pasan por el campo file `foto_portada` / `contrato_pdf` en `NewPropertyModal` / `EditPropertyModal` → `createPropiedad` / `updatePropiedad` → `POST`/`PUT /api/propiedades[/{id}]` → `guardar_archivo(archivo, subfolder)` genera nombre único con `uuid` y guarda en `uploads/portadas/` o `uploads/contratos/`; la ruta relativa se almacena en la columna correspondiente de `propiedades`.

### 6.5 Vincular carpeta multimedia (carpeta de videos local)
En `NewPropertyModal` / `EditPropertyModal`, el usuario pulsa **📂 Examinar…** o escribe la ruta a mano en el campo `carpeta_videos_local`. Examinar sigue esta cadena: `FolderPicker` → `seleccionarCarpeta(valorActual)` → `POST /api/seleccionar-carpeta` → `subprocess.run([sys.executable, "selector_carpeta.py", ruta_inicial])`, sin shell → diálogo tkinter `askdirectory` → JSON `{"ruta"}` por stdout. La ruta elegida se guarda en `Propiedad.carpeta_videos_local`. Para abrirla: `PropertyModal` → `openLocalFolder(id)` → `POST /api/propiedades/{id}/abrir-carpeta` → backend valida que el directorio existe y ejecuta `subprocess.Popen(["explorer", ruta])`.

### 6.5b Registrar un pago ("Renta pagada")
`PropertyCard`, botón "Renta pagada" → `App.handleRegistrarPago(property, 1)` → `registrarPago(id, 1)` → `POST /api/propiedades/{id}/registrar-pago`. El backend avanza `pagado_hasta` un mes y responde con la propiedad, con `meses_atraso` y `estado_pago` recalculados por `atraso.py`. La tarjeta anima y el toast ofrece "Deshacer", que llama a `registrarPago(id, -1)`. Para corregir varios meses a la vez, se edita la propiedad (`AtrasoInput`), y el `PUT` recalcula `pagado_hasta` desde el número indicado.

### 6.6 Cargar y previsualizar planilla
`SpreadsheetModal` → `saveHojaCalculo(formData)` (por `ruta_local` o subiendo `.xlsx`/`.csv`) → `POST /api/hoja-calculo` → guarda la ruta en `models.Configuracion` (`clave="hoja_calculo_ruta"`) y devuelve `HojaCalculoInfo`. Luego `App.jsx` → `fetchHojaCalculo(sheetName)` → `GET /api/hoja-calculo` → `parse_hoja_calculo` lee encabezados y primeras filas con `openpyxl` (o `csv`) → `SpreadsheetPreview` renderiza la tabla y permite abrir el archivo en Excel con `openHojaCalculo()` → `POST /api/hoja-calculo/abrir` → revalida la extensión (`validar_extension_planilla`, 400 si no es planilla) y que sea un archivo → `os.startfile(ruta)` (sin shell ni respaldo `cmd`; 500 si falla).

## 7. Formateo de fechas y moneda

| Lugar | Función | Qué formatea |
|-------|---------|--------------|
| `frontend/src/utils/formatters.js` | `formatCurrency(amount)` | Monto en pesos CLP, locale `es-CL`, sin decimales (ej. `$650.000`). Usado en `App.jsx`, `PropertyCard.jsx`, `PropertyModal.jsx`. |
| `frontend/src/utils/formatters.js` | `formatDate(dateString)` | Fecha ISO `YYYY-MM-DD` → `dd/mm/aaaa` (ej. `15/03/2025`). Usado en `PropertyCard.jsx` y `PropertyModal.jsx`. |
| `frontend/src/utils/formatters.js` | `isoToDisplay`, `displayToIso`, `maskDateInput` | Conversión ISO ⇄ dd/mm/aaaa (valida días reales y bisiestos) y máscara de escritura. Usadas por `DateInput.jsx`. |
| `frontend/src/components/DateInput.jsx` | — | Entrada de fechas en formularios: el usuario ve dd/mm/aaaa y el estado y la API quedan en ISO. |
| `frontend/src/utils/formatters.js` | `getAlertStyle(alerta)` | Colores de badge, borde, fondo y texto según semáforo (rojo/amarillo/naranja/verde). Usado en `PropertyCard.jsx`, `PropertyModal.jsx`, `Header.jsx`. |
| `frontend/src/components/Header.jsx` | `Intl.DateTimeFormat('es-CL', ...)` | Fecha actual mostrada en la barra superior. |
| `backend/main.py` | `parse_hoja_calculo` | Fechas de celdas Excel a `dd/mm/YYYY`; números con separador de miles y 2 decimales si es necesario. |
| `backend/main.py` | `calcular_alerta` | Calcula días para vencer y meses desde último IPC para el motivo de alerta (texto en español). |

## 8. Configuración

| Elemento | Valor / detalle |
|----------|-----------------|
| Puerto backend | `8000` (`start-backend.bat`, uvicorn `--port 8000`, host `127.0.0.1`). El proxy de Vite apunta a `http://127.0.0.1:8000`. |
| Puerto frontend | `3000` (Vite dev, `start-frontend.bat`, `start-app.bat` abre `localhost:3000`). |
| CORS y red | Listas en `seguridad_red.py`:<br>• `ORIGENES_PERMITIDOS`: `http://localhost` y `http://127.0.0.1`, puertos 3000 y 8000.<br>• `HOSTS_PERMITIDOS`: `localhost` y `127.0.0.1`.<br><br>En `main.py`:<br>• `CORSMiddleware` con esos orígenes, `allow_credentials=False`, métodos GET/POST/PUT/DELETE y header `Content-Type`.<br>• `TrustedHostMiddleware`: un `Host` ajeno recibe 400.<br>• Middleware `verificar_origen`: un `Origin` ajeno recibe 403 "Origen no permitido.". Las peticiones sin `Origin` pasan. |
| Variable de entorno frontend | `VITE_API_URL` (default `http://localhost:8000`); definido en `frontend/.env.example` (el `.env` real no se lee ni se publica por contener datos del entorno). |
| Base de datos | SQLite en `backend/arriendos.db`; `database.py` construye `DATABASE_URL = f"sqlite:///{BASE_DIR / 'arriendos.db'}"` con `check_same_thread=False`. |
| Almacenamiento archivos | `backend/uploads/` con subcarpetas `portadas/`, `contratos/`, `planillas/`. Servidos estáticamente en `/uploads`. |
| Hoja de cálculo | Ruta guardada en tabla `configuraciones` (`clave="hoja_calculo_ruta"`); puede ser ruta local de Windows o archivo subido a `uploads/planillas/`. |

## 9. Puntos de extensión / cómo modificar X

### Agregar un campo a la propiedad
1. `backend/models.py`: añadir la columna a `Propiedad` (nullable). **Y** declararla en `COLUMNAS_ADITIVAS` de `backend/migraciones.py`: `create_all` no altera tablas existentes, y la migración la agrega al arrancar, con respaldo previo `arriendos.backup-<fecha>.db`. **No** borres `arriendos.db`.
2. `backend/schemas.py`: añadir el campo a `PropiedadBase` (y heredado por `PropiedadCreate`/`PropiedadResponse`).
3. `backend/main.py`: añadir el parámetro `Form(...)` en `crear_propiedad` y `actualizar_propiedad`, y asignarlo al modelo.
4. `frontend/src/components/NewPropertyModal.jsx` y `EditPropertyModal.jsx`: añadir el input al `formData` y al `FormData` enviado.
5. `frontend/src/components/PropertyCard.jsx` / `PropertyModal.jsx`: mostrar el nuevo campo donde corresponda.

### Agregar un endpoint
1. Definir la función en `backend/main.py` con el decorador `@app.get/post/put/delete`.
2. Usar `Depends(get_db)` para acceso a BD y retornar un esquema de `schemas.py`.
3. (Opcional) Añadir la función de consumo en `frontend/src/services/api.js` y llamarla desde el componente de React.

### Cambiar el formato de fecha/moneda
Editar `frontend/src/utils/formatters.js` (`formatDate`, `formatCurrency`, `getAlertStyle`); los cambios se reflejan automáticamente en todos los componentes que las importan.

### Cambiar puerto o CORS
Editar `start-backend.bat` (puerto uvicorn) y `backend/seguridad_red.py` (`ORIGENES_PERMITIDOS`, `HOSTS_PERMITIDOS`, y sus tests en `test_seguridad_red.py`). Actualizar `VITE_API_URL` y el proxy de `frontend/vite.config.js` si cambia el puerto del backend.

---

_Nota de alcance: este documento no contiene datos personales (nombres, direcciones, montos reales) de `backend/arriendos.db`, `backend/uploads/planillas/*.xlsx` ni `frontend/.env`. Se describe solo propósito y esquema._
