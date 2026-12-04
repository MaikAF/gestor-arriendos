# Análisis de seguridad — Gestor de Arriendos

> Elaborado por Claude en modo ausente (2026-11-27), sobre el código **incluyendo los cambios de las Tareas 3 a 6**.
> **No se aplicó ninguna corrección**: la tarea pide analizar y sugerir, y algunas correcciones afectan cómo usas la app (por ejemplo, el acceso desde otro equipo de la red) o son irreversibles (reescribir el historial de git). Cada hallazgo indica la corrección propuesta y si necesita tu decisión.

## Contexto y modelo de amenaza
- La app es **local, de un solo usuario y sin autenticación**: FastAPI en `:8000`, Vite en `:3000`, todo en Windows.
- Los riesgos reales son tres:
  1. **otros equipos de la red local** (wifi de la casa, una red pública si el notebook sale);
  2. **cualquier página web abierta en tu navegador**, que puede llamar a `localhost:8000` gracias al CORS abierto;
  3. **la exposición de datos personales** (nombres, teléfonos, montos y direcciones) por medio de git o de respaldos.

## Resumen

| # | Severidad | Hallazgo | Decisión tuya |
|---|---|---|---|
| 1 | 🔴 Crítica | ~~Datos personales versionados en git (`arriendos.db`, planillas con tu nombre en el archivo, `.env`)~~ **Corregido 2026-12-03** (historial purgado) | Hecho |
| 2 | 🔴 Alta | ~~La API escucha en `0.0.0.0` sin autenticación: cualquiera en tu red puede leer, editar o borrar todo~~ **Corregido 2026-11-28** (solo este PC: `127.0.0.1`) | Respondido: solo este PC |
| 3 | 🔴 Alta | ~~CORS `*` con `allow_credentials=True`: cualquier web que visites puede operar la API~~ **Corregido 2026-11-28** | No (corrección segura) |
| 4 | 🟠 Media | ~~`shell=True` con una ruta controlada por el usuario en `abrir_hoja_calculo_local`~~ **Corregido 2026-11-28** | No |
| 5 | 🟠 Media | ~~Se suben archivos con la extensión que manda el cliente y se sirven en `/uploads` (posible XSS almacenado)~~ **Descartado 2026-12-03 (uso personal, sin usos maliciosos)** | No |
| 6 | 🟠 Media | ~~Endpoints que abren programas o diálogos en el PC (`abrir-carpeta`, `hoja-calculo/abrir`, `seleccionar-carpeta`), alcanzables desde la red o desde webs~~ **Corregido 2026-11-28** con 2 y 3, más las verificaciones de `Origin` y `Host` | Se resuelve con 2 y 3 |
| 7 | 🟠 Media | ~~Dependencias con vulnerabilidades conocidas de DoS (starlette 0.37.2 y python-multipart 0.0.9)~~ **Descartado 2026-12-03 (uso personal, sin usos maliciosos)** | No |
| 8 | 🟡 Baja | ~~Sin límite de tamaño en las subidas~~ **Descartado 2026-12-03 (uso personal, sin usos maliciosos)** | No |
| 9 | 🟡 Baja | ~~Los mensajes de error exponen rutas y excepciones internas (`detail=f"...{str(e)}"`)~~ **Descartado 2026-12-03 (uso personal, sin usos maliciosos)** | No |
| 10 | 🟡 Baja | Los respaldos de migración (`arriendos.backup-*.db`) contienen los mismos datos personales | Informativo |
| 11 | 🟡 Baja | `uvicorn --reload` en el script de uso diario | No |
| 12 | ℹ️ Proceso | Los workers de IA ejecutaron git destructivo en el árbol compartido (incidente del 2026-11-27) | Sí (flujo de trabajo) |

---

## Detalle y correcciones propuestas

### 1. 🔴 Datos personales en el repositorio git
**Evidencia** (`git ls-files`):
- `backend/arriendos.db`, la BD con propiedades, montos y ahora arrendatarios.
- `backend/uploads/planillas/*_ARRIENDOS 2025 <tu nombre>.xlsx` (3 archivos), con direcciones, arrendatarios y pagos.
- `frontend/.env`. Hoy solo trae `VITE_API_URL`, sin secretos, pero un `.env` no debería versionarse.
- `Control_Arriendos_Ejemplo.xlsx`, que **es de ejemplo** y tiene otra estructura (`ID, Inmueble, Arrendatario…`). Conviene confirmar que sus datos sean ficticios.

**Riesgo:** el remoto es `github.com/MaikAF/gestor-arriendos`. **No se pudo verificar si el repositorio es público**, porque `gh` no está instalado. Si lo es, esos datos ya están expuestos, y siguen en el historial aunque borres los archivos.

**Corrección:**
1. ~~*Reversible:* `git rm --cached backend/arriendos.db "backend/uploads/planillas/*.xlsx" frontend/.env` y agregar al `.gitignore` las líneas `backend/arriendos.db`, `backend/uploads/planillas/*`, `frontend/.env` y `backend/*.backup-*.db` (esta última ya está).~~ **Hecho 2026-11-28:** salieron del índice (siguen en el disco) y el `.gitignore` ignora `backend/*.db`, `backend/uploads/planillas/*` (salvo `.gitkeep`) y `.env` (salvo `.env.example`).
~~2. *Irreversible, tu decisión:* purgar el historial con `git filter-repo --path backend/arriendos.db --path backend/uploads/planillas --path frontend/.env --invert-paths` y luego hacer `push --force`. Si el repositorio fue público, considera que los datos ya pudieron copiarse.~~
~~3. Hacer el repositorio **privado** en GitHub, si no lo es.~~

**Estado (2026-12-03): corregido.** El repositorio es privado. Se purgó el historial con `git filter-repo` (`backend/arriendos.db`, `backend/uploads/planillas/*.xlsx` y `frontend/.env`), se borró y se creó de nuevo el repositorio en GitHub (así desaparece `refs/pull/2`) y se subieron `main` y `claude-dev` limpias. La carpeta local se reemplazó por el clon limpio. Quedan en el disco `C:\dev\gestor-arriendos-viejo` y `C:\dev\gestor-arriendos-respaldo.git`, que conservan el historial viejo: bórralos cuando confirmes que todo funciona. `Control_Arriendos_Ejemplo.xlsx` tiene datos ficticios (confirmado por el usuario).

### 2. 🔴 API expuesta a la red local sin autenticación
**Evidencia:** `start-backend.bat` usa `uvicorn main:app --reload --host 0.0.0.0 --port 8000`. Ningún endpoint pide credenciales.

**Riesgo:** cualquier equipo en tu misma red, incluida una red pública si el notebook sale de casa, puede:
- listar las propiedades con los datos de los arrendatarios;
- editarlas o borrarlas, borrando también los contratos y fotos del disco;
- y hacer aparecer diálogos o abrir carpetas en tu PC.

**Corrección:**
- Si **solo usas la app en este PC**: cambia a `--host 127.0.0.1`. Es una línea y es reversible.
- Si la usas desde **otro dispositivo** (el código menciona un "modo kiosco"): mantén `0.0.0.0`, pero agrega **un token** (un header `X-Api-Key` comparado contra un valor en `backend/.env`, no versionado), restringe el firewall de Windows a la red privada y desactiva los endpoints que abren programas cuando la petición no viene de `127.0.0.1`.

### 3. 🔴 CORS abierto con credenciales
**Evidencia:** `main.py:45-50` → `allow_origins=["*"]`, `allow_credentials=True`, `allow_methods=["*"]` y `allow_headers=["*"]`.

**Riesgo:** cualquier página web que abras mientras la app corre puede hacer `fetch("http://localhost:8000/api/propiedades")`, leer tus datos y enviarlos a otro lado, o borrar propiedades con `DELETE`. Combinado con el punto 2, alcanza también a la red.

**Corrección:** `allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"]`, `allow_credentials=False` (la app no usa cookies) y `allow_methods=["GET", "POST", "PUT", "DELETE"]`. El frontend no cambia: el proxy de Vite y `VITE_API_URL` siguen funcionando.

**Estado (2026-11-28): corregido, junto con los puntos 2 y 6.** Las listas permitidas están en `backend/seguridad_red.py`. Ahora:
- uvicorn escucha en `127.0.0.1`;
- el CORS solo acepta `localhost`/`127.0.0.1` en los puertos 3000 y 8000, sin credenciales;
- `TrustedHostMiddleware` acepta solo los hosts `localhost` y `127.0.0.1`, lo que frena el DNS rebinding;
- el middleware `verificar_origen` devuelve 403 a cualquier petición con un `Origin` ajeno. Hace falta porque un `POST` con `FormData` es una petición "simple": el CORS no la bloquea y el servidor la ejecutaría igual.

### 4. 🟠 `shell=True` con una ruta controlada por el usuario
**Evidencia:** `main.py:691` (`abrir_hoja_calculo_local`, respaldo si falla `os.startfile`) ejecuta `subprocess.Popen(["cmd", "/c", "start", "", ruta], shell=True)`. `ruta` viene de la BD y la escribe el usuario en `POST /api/hoja-calculo` (`ruta_local`). Solo se valida que el archivo exista.

**Riesgo:** con `cmd /c`, caracteres como `&`, `|` o `^` en el nombre de un archivo existente permiten ejecutar comandos. Es explotable si alguien puede vincular una ruta (puntos 2 y 3) y el archivo existe.

**Corrección:** eliminar el respaldo `cmd /c start` (`os.startfile` basta en Windows) o, como mucho, usar `subprocess.Popen(["explorer", ruta])` **sin** `shell=True`. Además, validar que la extensión sea `.xlsx`, `.xlsm` o `.csv` también para `ruta_local`.

**Estado (2026-11-28): corregido.** Se eliminó el respaldo `cmd /c start`, así que queda solo `os.startfile`. `validar_extension_planilla` se aplica al vincular `ruta_local` y otra vez al abrir. Esto también cubre las rutas que ya estaban guardadas.

### 5. 🟠 Subida de archivos: la extensión la decide el cliente y se sirve en `/uploads`
**Evidencia:** `guardar_archivo` (`main.py:121`) usa `Path(archivo.filename).suffix` sin validar, para portadas y contratos. Todo `uploads/` se sirve con `StaticFiles` en `/uploads`, en el mismo origen que la API.

**Riesgo:** subir como "portada" un `.html` o `.svg` con JavaScript deja un archivo servido desde `localhost:8000`. Abrirlo ejecuta código con acceso a la API (**XSS almacenado**). También permite llenar el disco con archivos arbitrarios.

**Corrección:**
- Lista blanca por tipo: portadas `.jpg/.jpeg/.png/.webp`, verificadas con Pillow, que ya es una dependencia, mediante `Image.open(...).verify()`; contratos `.pdf`, verificando que el archivo empiece con `%PDF-`.
- La extensión se asigna en el servidor según el tipo verificado.
- Opcional: servir `uploads` con `Content-Disposition: attachment` para tipos no permitidos y con el header `X-Content-Type-Options: nosniff`.

**Estado (2026-12-03): descartado por decisión del usuario.** Es una app de uso personal, solo accesible desde este PC (`127.0.0.1`), así que no se consideran usos maliciosos.

### 6. 🟠 Endpoints que ejecutan acciones en el escritorio
**Evidencia:** `POST /api/propiedades/{id}/abrir-carpeta` (`explorer`), `POST /api/hoja-calculo/abrir` (`os.startfile`) y `POST /api/seleccionar-carpeta` (diálogo tkinter, Tarea 4). Ninguno usa shell, salvo el punto 4.

**Riesgo:** desde la red o desde una web (puntos 2 y 3) se pueden abrir ventanas o programas en tu PC. `os.startfile` sobre una ruta vinculada (`ruta_local` acepta **cualquier archivo existente**) podría abrir un `.exe` o un `.bat`.

**Corrección:** restringir estos endpoints a peticiones desde `127.0.0.1` (`request.client.host`), validar la extensión en `ruta_local` (punto 4) y, en `carpeta_videos_local`, exigir que sea una carpeta, lo que ya se hace al abrirla.

### 7. 🟠 Dependencias desactualizadas
**Evidencia:** `requirements.txt` fija `fastapi==0.112.0`, que trae **starlette 0.37.2** (verificado en el venv de pruebas), y `python-multipart==0.0.9`.

**Riesgo:** hay avisos públicos de **denegación de servicio** al parsear `multipart/form-data` en esas versiones: starlette < 0.40 y python-multipart < 0.0.18. Las versiones exactas corregidas deben confirmarse con `pip-audit`, porque esta revisión no tuvo acceso a la base de avisos. El impacto es bajo en una app local, pero sube si se expone a la red.

**Corrección:** ejecutar `pip install pip-audit && pip-audit -r backend/requirements.txt`, subir FastAPI, starlette y python-multipart a las versiones que indique, y repetir los tests (`python -m unittest discover -s backend`). En el frontend, `npm audit` en `frontend/`.

**Estado (2026-12-03): descartado por decisión del usuario.** Es una app de uso personal, solo accesible desde este PC (`127.0.0.1`), así que no se consideran usos maliciosos.

### 8. 🟡 Sin límite de tamaño en las subidas
**Evidencia:** `guardar_archivo` copia el stream completo (`shutil.copyfileobj`), y lo mismo hace la subida de planillas.

**Corrección:** cortar a partir de un máximo razonable (por ejemplo 10 MB para imágenes, 20 MB para PDF y planillas), contando los bytes mientras se copia, y responder 413.

**Estado (2026-12-03): descartado por decisión del usuario.** Es una app de uso personal, solo accesible desde este PC (`127.0.0.1`), así que no se consideran usos maliciosos.

### 9. 🟡 Mensajes de error con detalles internos
**Evidencia:** varios `detail=f"... Detalle: {str(e)}"` (`main.py:131, 348, 466, 506, 621 y 696`) y rutas completas del disco en los mensajes 400.

**Corrección:** devolver mensajes genéricos al cliente y registrar el detalle con `logging`. Las rutas del propio usuario pueden quedarse en los mensajes, porque ayudan a corregir errores, siempre que la API no esté expuesta (punto 2).

**Estado (2026-12-03): descartado por decisión del usuario.** Es una app de uso personal, solo accesible desde este PC (`127.0.0.1`), así que no se consideran usos maliciosos.

### 10. 🟡 Respaldos de migración
**Evidencia:** la migración (Tarea 5a) crea `backend/arriendos.backup-AAAAMMDD-HHMMSS.db`, una copia completa con datos personales. Ya está ignorada en git.

**Corrección:** informativo. Inclúyelos en tu política de respaldo y bórralos cuando ya no los necesites.

### 11. 🟡 `--reload` en el uso diario
**Evidencia:** `start-backend.bat` usa `uvicorn ... --reload`, que vigila archivos y reinicia el servidor. Es para desarrollo.

**Corrección:** quitar `--reload` del script de uso diario y crear, si quieres, un `start-backend-dev.bat` con `--reload`.

### 12. ℹ️ Proceso: agentes con acceso a git
**Evidencia:** incidente del 2026-11-27, descrito en `docs/informe_ausente.md`: un worker ejecutó `git stash`, y luego se revirtieron archivos y se borraron otros no versionados.

**Corrección:**
- Commits WIP en una rama antes de delegar.
- Un worktree por worker (`--worktree new-child`).
- Prohibir explícitamente los comandos git de escritura (ya está en `docs/opencode_instructions.md`).
- Si la herramienta lo permite, bloquearlos con permisos.

---

## Buenas prácticas que ya se cumplen ✅
- SQLAlchemy ORM en todas las consultas, sin SQL con concatenación de entradas. La migración solo usa nombres de una constante.
- `subprocess` con lista de argumentos y **sin shell** en `abrir-carpeta` y `seleccionar-carpeta`.
- Validación de entradas del arrendatario y del día de pago en el backend (Tareas 5 y 6), replicada en el frontend.
- React renderiza los datos como texto: no hay `dangerouslySetInnerHTML`. Los enlaces `tel:` y `mailto:` usan valores ya validados.
- Nombres de archivo subidos con `uuid`, lo que evita colisiones y *path traversal* en el nombre.
- La migración es aditiva y crea un respaldo antes de alterar la BD.

## Orden sugerido para corregir
1. **Hoy:** el punto 1, pasos 1 y 3: sacar los datos personales del índice y hacer el repositorio privado. Decidir el paso 2 (purga del historial).
2. **Rápido y reversible:** los puntos 3 (CORS), 4 (quitar `shell=True`), 11 (`--reload`) y 2 (`127.0.0.1`), si no usas otro dispositivo.
3. ~~**Siguiente iteración:** los puntos 5 y 8 (validación y límite de subidas), 6, 7 y 9.~~ (2026-12-03: 6 ya corregido; 5, 7, 8 y 9 descartados por ser una app de uso personal.)

Puedo implementar 2, 3, 4, 5, 6, 8, 9 y 11 como una tarea normal (ficha, delegación y revisión) cuando lo apruebes. Los puntos 1.2 y 7 conviene que los ejecutes tú o que los apruebes explícitamente.
