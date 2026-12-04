# Ficha OpenCode — Tarea 8: Errores de las pruebas manuales

> Fichas anteriores en `docs/historial/` (la anterior es `tarea7_atraso.md`). Origen: sección "Descubrimientos en pruebas manuales" de `docs/pendientes.md`.
>
> Se divide en **dos entregas que no comparten archivos**. Cada una la hace un worker en su propio worktree:
> - **8a: backend** (nombre de la planilla y carpeta inicial del selector).
> - **8b: frontend** (cuerpo de "Examinar" y paso del monto).
>
> El cuarto punto, la carpeta duplicada en Orca (`orca/workspaces/gestor-arriendos/ruffe`), ya lo resolvió Claude: comprobó que todo su contenido estaba en `C:\dev` y la borró con la aprobación del usuario (2026-11-30).

## Contexto mínimo
- Backend: FastAPI en `backend/main.py`. Las funciones puras van en módulos sin dependencias (`validaciones.py`, `selector_carpeta.py`) y se prueban con `unittest`. Lee `docs/software_analisis.md`, secciones 3, 5 y 6.5/6.6.
- Frontend: React + Vite. `services/api.js` hace las llamadas, y `NewPropertyModal.jsx`/`EditPropertyModal.jsx` son los formularios.

## Errores y causa (diagnóstico de Claude)
1. **El nombre del Excel aparece como `aebbad35-…_ARRIENDOS 2025 ….xlsx`.** En `POST /api/hoja-calculo` (rama `archivo`, `main.py` ~línea 717) el archivo subido se guarda como `f"{uuid.uuid4()}_{archivo.filename}"`, y las respuestas devuelven `"nombre": file_path.name` (5 lugares: ~líneas 168, 207, 280, 295 y 310). Además, `archivo.filename` se usa **sin limpiar**: un nombre como `..\..\x.xlsx` se sale de `uploads/planillas` (*path traversal*). Y el mensaje de error de esa rama está desactualizado ("Debe ser .xlsx o .csv").
2. **"Examinar" da "There was an error parsing the body".** Si el campo de carpeta está vacío, `seleccionarCarpeta('')` envía un `FormData` **sin campos**. El navegador manda un multipart vacío que el parser del servidor no acepta, y FastAPI responde 400 antes de entrar al endpoint. El usuario además pide que, sin ruta, el diálogo se abra en el **Escritorio**.
3. **El monto no acepta valores no redondeados.** Los dos inputs `monto_arriendo` tienen `step="1000"`, y el navegador bloquea el envío de cualquier monto que no sea múltiplo de 1000 (por ejemplo, 650500). La regla de que sea mayor que 0 se mantiene.

---

## 8a — Backend

### Diseño
1. **`backend/validaciones.py`**: agrega dos funciones puras.
   ```python
   _RE_PREFIJO_UUID = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}_")

   def nombre_seguro_archivo(nombre: Optional[str]) -> str
   def nombre_visible_planilla(nombre: str) -> str
   ```
   - `nombre_seguro_archivo`: se queda solo con el último componente, sea cual sea el separador. Convierte `\` en `/`, toma lo que hay después del último `/` y aplica `strip()`. Si queda vacío, o es `.` o `..`, lanza `ValueError("Nombre de archivo no válido.")`. Ejemplos: `"C:\\x\\a.xlsx"` → `"a.xlsx"`, `"../../a.xlsx"` → `"a.xlsx"`, `"a.xlsx"` → `"a.xlsx"`, `None` / `""` / `".."` / `"carpeta/"` → `ValueError`.
   - `nombre_visible_planilla`: si el nombre empieza con un UUID seguido de `_` **y** lo que sigue no está vacío, devuelve lo que sigue. Si no, devuelve el nombre sin cambios. Ejemplos: `"aebbad35-ea5f-486e-b28b-b457ee6d0cb1_ARRIENDOS 2025.xlsx"` → `"ARRIENDOS 2025.xlsx"`, `"ARRIENDOS.xlsx"` → igual, `"<uuid>_"` → igual (no deja un nombre vacío), `"1234_ARRIENDOS.xlsx"` → igual.
2. **`backend/main.py`** (cambios puntuales, solo en estos lugares):
   - Los 5 `"nombre": file_path.name` pasan a `"nombre": nombre_visible_planilla(file_path.name)`. **No** cambies `ruta`: sigue siendo la ruta real.
   - En la rama `archivo` de `POST /api/hoja-calculo`:
     - calcula `nombre = nombre_seguro_archivo(archivo.filename)`; si lanza `ValueError`, responde 400 con el mensaje;
     - reemplaza el chequeo manual de extensión por `validar_extension_planilla(nombre)` (400 con su mensaje), lo que corrige el texto desactualizado;
     - guarda como `f"{uuid.uuid4()}_{nombre}"`.
   - Importa las funciones nuevas desde `validaciones`. No toques nada más.
3. **`backend/selector_carpeta.py`**:
   ```python
   def ruta_por_defecto(home: Optional[str] = None) -> Optional[str]
   ```
   - `home` es `os.path.expanduser("~")` si no se pasa (el parámetro existe para los tests).
   - Revisa en este orden y devuelve la **primera que exista como carpeta**: `home\Desktop`, `home\OneDrive\Desktop`, `home\OneDrive\Escritorio`, `home\Escritorio`. Si ninguna existe, devuelve `home` si existe, y si no, `None`.
   - En `seleccionar_carpeta`: `dir_inicial = normalizar_ruta_inicial(ruta_inicial) or ruta_por_defecto()`.
   - `normalizar_ruta_inicial` **no cambia**: sus tests actuales deben seguir pasando.
4. **Tests**:
   - `backend/test_validaciones.py`: casos de `nombre_seguro_archivo` y `nombre_visible_planilla`, con todos los ejemplos del punto 1.
   - `backend/test_selector_carpeta.py`: `ruta_por_defecto` con un `tempfile.mkdtemp()` como `home`:
     - con `Desktop` creada, la devuelve;
     - solo con `OneDrive\Escritorio`, devuelve esa;
     - si existen `Desktop` y `OneDrive\Desktop`, gana `Desktop`;
     - sin ninguna, devuelve `home`;
     - con un `home` inexistente, devuelve `None`.
   - Ningún test abre el diálogo ni importa `main`.

### Archivos permitidos (8a)
`backend/validaciones.py`, `backend/main.py`, `backend/selector_carpeta.py`, `backend/test_validaciones.py`, `backend/test_selector_carpeta.py`.

### Fuera de alcance (8a)
El frontend, el renombrado de los archivos que ya existen en `uploads/planillas/` (el nombre visible se arregla sin renombrarlos), `backend/arriendos.db`, `backend/uploads/` y la validación de rutas de `ruta_local` y `carpeta_videos_local` (es otro pendiente).

### Criterios de aceptación (8a)
- (a) OpenCode:
  - `cd backend && py -3.12 -m unittest discover -v` pasa entero; pega el resumen final;
  - `py -3.12 -m py_compile main.py validaciones.py selector_carpeta.py` no da errores;
  - `grep -n "file_path.name" main.py` solo muestra los 5 usos envueltos en `nombre_visible_planilla(`;
  - `grep -nF "archivo.filename" main.py` muestra que solo se usa dentro de `nombre_seguro_archivo(`, más el `if archivo and archivo.filename` que ya existe.
- (b) Claude y el usuario:
  - con el backend corriendo, la planilla vinculada muestra su nombre sin el UUID;
  - un upload con `filename="..\\..\\x.xlsx"` queda dentro de `uploads/planillas/`;
  - un `.txt` devuelve 400 con el mensaje nuevo;
  - "Examinar" sin ruta abre el diálogo en el Escritorio (después de la 8b).

---

## 8b — Frontend

### Diseño
1. **`frontend/src/services/api.js`**, `seleccionarCarpeta`: agrega **siempre** el campo, `formData.append('ruta_inicial', rutaInicial || '')`, y quita el `if`. Así el multipart nunca va vacío. El backend ya trata `''` como "sin ruta".
2. **`frontend/src/components/NewPropertyModal.jsx`** y **`EditPropertyModal.jsx`**: en el input `monto_arriendo`, cambia `step="1000"` por `step="1"`. Mantén `min="0"` y la validación `Number(...) <= 0` con su mensaje.

### Archivos permitidos (8b)
`frontend/src/services/api.js`, `frontend/src/components/NewPropertyModal.jsx`, `frontend/src/components/EditPropertyModal.jsx`.

### Fuera de alcance (8b)
El backend, `FolderPicker.jsx` y cualquier otro cambio de estilo.

### Criterios de aceptación (8b)
- (a) OpenCode:
  - desde `frontend/`, `npm run build` termina sin errores;
  - `node --test src/utils/` pasa;
  - `grep -rn "step=\"1000\"" src/` no encuentra nada;
  - `grep -n "ruta_inicial" src/services/api.js` muestra un solo `append` sin `if`.
- (b) Claude y el usuario:
  - "Examinar" con el campo vacío abre el diálogo (en el Escritorio) sin el error de parseo;
  - un monto de 650500 se guarda;
  - un monto de 0 sigue mostrando "Por favor ingresa un monto de arriendo válido.".

---

## Instrucciones para OpenCode
- Haz **solo la entrega que te asignaron** (8a u 8b).
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes `uvicorn`** ni `npm run dev`, ni importes `backend/main.py`.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff` y `git show HEAD:<ruta>`.
- No toques `backend/arriendos.db`, `backend/uploads/` ni `frontend/.env`.
- Edita con cambios puntuales: no reescribas archivos completos.
- Copia los mensajes textualmente desde esta ficha, con tildes.
- Completa la sección "Reporte" de tu entrega con evidencia (la salida real de los comandos). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` **con el dispatchId** y un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)
### 8a
Worker `ctx_01773aa92b0d`, worktree `tarea8a-backend` sobre `789b5bd`, terminó con `worker_done` y dejó el informe en `Reporte_8a.md`, dentro de su worktree. Resumen:
- tocó los 5 archivos permitidos;
- `unittest discover` corrió 109 tests, OK;
- `py_compile` no dio errores;
- los 5 `file_path.name` quedaron envueltos;
- `archivo.filename` solo aparece en el `if` que ya existía y dentro de `nombre_seguro_archivo`.

Dejó como "no probados" los criterios (b).

### 8b
Worker `ctx_724b47ecbe99`, worktree `tarea8b-frontend` sobre `789b5bd`, terminó con `worker_done`. Informe: 3 archivos permitidos; `npm run build` funciona; `node --test src/utils/` pasa 70 tests con 0 fallos; el grep de `step="1000"` no encuentra nada; `ruta_inicial` tiene un solo `append` sin `if`. Quedó sin probar lo que necesita el backend o el navegador (Examinar sin ruta, montos 650500 y 0).

## Revisión (Claude)
### 8b — 2026-11-30
- **Veredicto: aprobada.** Revisé `git status`, `git diff --stat` y el diff, en ese orden, y recién después el reporte. Son 3 archivos (+3/−5), todos permitidos, sobre la base correcta, y el diff coincide con el reporte.
- **Seguridad:** no aparecen secretos, dependencias nuevas ni cambios de red.
- **Correcciones:** ninguna. Apliqué el diff a `claude-dev` con `git apply`.
- **Pendiente:** la verificación integrada (b), junto con la 8a.

### 8a — 2026-11-30
- **Veredicto: aprobada con una corrección.** Son 5 archivos (+196/−14), todos permitidos, sobre la base correcta. El diff coincide con el reporte.
- **Diferencia entre el reporte y el diff:** el reporte dice que una extensión inválida responde 400, pero en el diff `validar_extension_planilla(nombre)` quedaba **fuera** del `try`. El `ValueError` no se capturaba y la respuesta habría sido **500**. **Corrección de Claude:** moví la llamada dentro del mismo `try` que `nombre_seguro_archivo`.
- **Seguridad:** el *path traversal* al subir planillas quedó cerrado (verificado abajo). No aparecen secretos, dependencias nuevas ni `shell=True`.

### Verificación integrada (b), ejecutada una vez por Claude
Se hizo sobre una **copia** de `backend/` y de la BD en el scratchpad, con uvicorn en `127.0.0.1:8765`. La BD real no se tocó.

| Prueba | Resultado |
|---|---|
| `unittest discover` (backend, con la corrección) | `Ran 109 tests … OK` |
| `npm run build` y `node --test src/utils/` (frontend) | build OK; `pass 70`, `fail 0` |
| Subir con `filename=..\..\x.csv` | 200; guardado en `uploads\planillas\880902bb-…_x.csv`; `nombre: "x.csv"`. No se creó nada fuera de `planillas/` |
| `GET /api/hoja-calculo` | `nombre` = `x.csv`, sin UUID |
| Subir `notas.txt` | 400 "Formato de archivo no permitido. Debe ser .xlsx, .xlsm o .csv" |
| Subir `filename=..` | 400 "Nombre de archivo no válido." |
| Multipart vacío a `/api/seleccionar-carpeta` (lo que enviaba el frontend antes) | 400 "There was an error parsing the body": **confirma la causa del error** |
| `ruta_por_defecto()` en este PC | `C:\Users\<usuario>\Desktop` |

**No probado por Claude:** abrir el diálogo real de "Examinar" (es una ventana del escritorio que bloquea hasta 600 s) y el paso de 1 en el input del navegador. Quedan para la prueba manual del usuario.

### Prueba manual (usuario) — aprobada el 2026-11-30
1. **Examinar sin ruta:** en "Nueva propiedad", con el campo de carpeta vacío, pulsa "📂 Examinar…". Se abre el diálogo **en el Escritorio**, sin el error de parseo.
2. **Nombre de la planilla:** la vista previa muestra `ARRIENDOS 2025 ….xlsx`, sin el prefijo UUID.
3. **Monto:** guarda una propiedad con monto **650500**; se acepta. Con **0** aparece "Por favor ingresa un monto de arriendo válido.".

## Notas de entorno (errores repetibles)
- `grep` con patrones que contienen `*` o `.`: usa `grep -F` para buscar el texto literal.
- Python: `python` es el alias de la Microsoft Store. Usa `py -3.12 -m unittest discover` desde `backend/`; `py -3.13` no tiene las dependencias.
- **PROHIBIDO para los workers:** `git stash`, `git checkout`, `git restore`, `git reset` y `git clean`, o cualquier comando git que modifique el working tree o el índice. Para ver el original de un archivo usa solo `git show HEAD:<ruta>` o `git diff`.
- No lances varios workers sobre el mismo working tree. Si hace falta paralelismo, usa `--worktree new-child`.
- Si un modelo del enrutador falla por contexto, el worker debe parar y reportar, no reintentar reescribiendo archivos completos.
- Windows: las rutas con espacios van siempre entre comillas. Ejecuta `npm` solo desde `frontend/`.
- Envía siempre `worker_done` **con el dispatchId** y completa el Reporte con evidencia.
- Copia los mensajes de error textualmente desde la ficha, con tildes. No ajustes un test para que acepte un texto mal escrito.
- No modifiques código que no pide la ficha. Nunca importes `backend/main.py` ni ejecutes `uvicorn` contra `backend/`.
- En React, un `useEffect` que sincroniza props con el estado local no debe depender del estado que el usuario edita, porque pisa lo que está escribiendo.
- En los atributos JSX con comillas, la barra invertida es literal. No dejes imports sin usar ni uses componentes sin importar (el build no lo detecta).
- `orchestration worker-start --worktree new-child` crea el worktree desde `main`: pasa `--base-branch <rama actual>` y verifica la base con `git log -1` antes de revisar.
- El enrutador `omniroute/auto` puede elegir modelos que fallan (404 "unavailable for free", o `max_tokens` > 4096 en `groq/allam-2-7b`) y matar al worker a mitad de la tarea. Mantén las entregas pequeñas; el supervisor recupera el avance del worktree.
- La plantilla anidada `${`...`}` dentro de un `className` compila, pero mete el código como texto en las clases. Y `new FormData().append(...)` devuelve `undefined`: arma el FormData antes de pasarlo como `body`. Ni el build ni los tests detectan ninguno de los dos.
