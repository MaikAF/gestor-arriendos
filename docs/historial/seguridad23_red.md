# Ficha OpenCode — Seguridad: exposición en red (host, CORS, Origin y Host)

> Fichas anteriores en `docs/historial/`. Origen: `docs/analisis_seguridad.md`, puntos 2, 3 y 6, y `docs/pendientes.md`. El usuario confirmó que **usa la app solo desde este PC**.

## Contexto mínimo
- `start-backend.bat` ejecuta `uvicorn main:app --reload --host 0.0.0.0 --port 8000`: cualquier equipo de la red llega a la API.
- `backend/main.py:43-50`: `CORSMiddleware` con `allow_origins=["*"]`, `allow_credentials=True`, `allow_methods=["*"]` y `allow_headers=["*"]`.
- El frontend (Vite, puerto 3000) llama a `http://localhost:8000` (`VITE_API_URL`), siempre con `FormData` o sin cuerpo y sin headers propios. Usa los métodos GET, POST, PUT y DELETE. `frontend/vite.config.js` tiene un proxy `/api` y `/uploads` hacia `http://localhost:8000`.
- **Por qué no basta con el CORS:** un `POST` con `FormData` desde cualquier web es una petición "simple". El navegador la envía sin preflight y el backend la ejecuta (abrir carpetas, vincular rutas, crear propiedades), aunque la web no pueda leer la respuesta. Además, con DNS rebinding una web puede hacer `GET` "same-origin" a `127.0.0.1:8000`, con un `Host` ajeno. Por eso hace falta validar `Origin` y `Host`.

## Objetivo
Que la API solo sea alcanzable desde este PC y solo la puedan usar el frontend local o la documentación `/docs`.

## Diseño
1. **Nuevo módulo `backend/seguridad_red.py`.** Es puro: no importa `main`, `database` ni `fastapi`.
   ```python
   ORIGENES_PERMITIDOS = (
       "http://localhost:3000", "http://127.0.0.1:3000",
       "http://localhost:8000", "http://127.0.0.1:8000",   # /docs de FastAPI
   )
   HOSTS_PERMITIDOS = ("localhost", "127.0.0.1")

   def origen_permitido(origin: Optional[str]) -> bool:
       """None o "" (sin header Origin: curl, misma página) → True; si no, coincidencia exacta con ORIGENES_PERMITIDOS."""
   ```
   No normalices: `"http://localhost:3000/"`, `"HTTP://localhost:3000"`, `"http://localhost:3001"`, `"null"` y `"http://evil.com"` → `False`.
2. **`backend/main.py`**, solo el bloque de middlewares (~líneas 43-50) y los imports:
   - `CORSMiddleware`:
     - `allow_origins=list(ORIGENES_PERMITIDOS)`;
     - `allow_credentials=False`;
     - `allow_methods=["GET", "POST", "PUT", "DELETE"]`;
     - `allow_headers=["Content-Type"]`.
   - `from starlette.middleware.trustedhost import TrustedHostMiddleware` y `app.add_middleware(TrustedHostMiddleware, allowed_hosts=list(HOSTS_PERMITIDOS))`.
   - Un middleware HTTP `@app.middleware("http")` llamado `verificar_origen`. Si `not origen_permitido(request.headers.get("origin"))`, devuelve `JSONResponse(status_code=403, content={"detail": "Origen no permitido."})`. Si no, sigue con `await call_next(request)`.
   - Elimina el comentario "Permite cualquier origen…".
3. **`start-backend.bat`:** cambia `--host 0.0.0.0` por `--host 127.0.0.1`. No toques `--reload`, que es el punto 11 y está fuera de alcance.
4. **`frontend/vite.config.js`:** el `target` de `/api` y de `/uploads` pasa a `http://127.0.0.1:8000`. Node puede resolver `localhost` a `::1`, y uvicorn ya no escucha en IPv6.
5. **Nuevo `backend/test_seguridad_red.py`** (`unittest`, importa solo `seguridad_red`):
   - `origen_permitido` con `None`, `""` y los 4 orígenes permitidos → `True`;
   - con `http://evil.com`, `null`, `http://localhost:3001`, `http://localhost:3000/`, `HTTP://localhost:3000` y `http://192.168.1.10:3000` → `False`;
   - `"0.0.0.0"` y `"*"` no están en `HOSTS_PERMITIDOS`, y `"*"` no está en `ORIGENES_PERMITIDOS`.

## Archivos permitidos
- `backend/seguridad_red.py` (nuevo)
- `backend/test_seguridad_red.py` (nuevo)
- `backend/main.py`: solo los imports y el bloque de middlewares.
- `start-backend.bat`: solo la línea de `uvicorn`.
- `frontend/vite.config.js`: solo los dos `target`.
- `docs/opencode_instructions.md`: solo la sección "Reporte".

**Fuera de alcance:** `--reload` (punto 11), `frontend/.env`, `frontend/src/**`, los endpoints, la subida de archivos (punto 5), las dependencias (punto 7) y `start-app.bat` (abre `http://localhost:3000`, que sigue sirviendo).

## Criterios de aceptación
**(a) Los verifica OpenCode:**
- [ ] `cd backend; py -3.12 -m unittest discover` pasa. Pega el resumen. **No uses `python`**, que es el alias de la Microsoft Store.
- [ ] `grep -n '"\*"' backend/main.py` no da salida. Pega la salida.
- [ ] `grep -n "0.0.0.0" start-backend.bat frontend/vite.config.js` no da salida.
- [ ] `grep -n "allow_credentials" backend/main.py` muestra `False`.
- [ ] `py -3.12 -c "import ast;ast.parse(open('backend/main.py',encoding='utf-8').read())"` no da error.
- [ ] `cd frontend; npm run build` funciona. Pega las últimas líneas.
- [ ] `git diff --stat` y `git status --short` muestran solo los archivos permitidos, además de los cambios previos sin commit de la tarea anterior. **No los toques.**

**(b) Los verifican Claude y el usuario:**
- Claude, con `TestClient` sobre una copia de `backend/` y de la BD:
  - `GET /api/propiedades` con `Host: 127.0.0.1:8000` → 200; con `Host: evil.com` → 400;
  - `POST /api/seleccionar-carpeta` con `Origin: http://evil.com` → 403, sin abrir el diálogo;
  - el preflight `OPTIONS` con `Origin: http://localhost:3000` y `PUT` → 200 con `access-control-allow-origin: http://localhost:3000`, y con `Origin: http://evil.com` → no permitido;
  - una petición sin `Origin` → pasa.
- Claude: uvicorn real en `127.0.0.1:8000` responde en 127.0.0.1 y **no** en la IP de la LAN.
- Prueba manual del usuario: `start-all.bat`. La app carga, crea, edita y borra propiedades, abre la carpeta y la planilla, y Examinar funciona.

## Instrucciones para OpenCode
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes `uvicorn`** ni `npm run dev`, ni importes `backend/main.py`.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff` y `git show HEAD:<ruta>`. En el árbol hay cambios previos sin commit que **no son tuyos**: no los reviertas.
- No toques `backend/arriendos.db`, `backend/uploads/` ni `frontend/.env`.
- Edita con cambios puntuales: no reescribas `main.py` completo.
- Completa la sección "Reporte" con evidencia (la salida real de los comandos). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` con un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)

### Criterio (a) — Verificaciones estáticas y tests

1. **Tests unitarios** (`cd backend; py -3.12 -m unittest discover`):
```
..........................................................
----------------------------------------------------------------------
Ran 58 tests in 0.518s

OK
[migraciones] Respaldo creado antes de migrar: C:\Users\<usuario>\AppData\Local\Temp\tmpq5n82n_x\arriendos.backup-20261128-135121.db
[migraciones] Columnas agregadas: propiedades.arrendatario_nombre, propiedades.arrendatario_telefono, propiedades.arrendatario_email, propiedades.dia_pago
[migraciones] Respaldo creado antes de migrar: C:\Users\<usuario>\AppData\Local\Temp\tmpfcygj812\arriendos.backup-20261128-135121.db
[migraciones] Columnas agregadas: propiedades.arrendatario_nombre, propiedades.arrendatario_telefono, propiedades.arrendatario_email, propiedades.dia_pago
[migraciones] Respaldo creado antes de migrar: C:\Users\<usuario>\AppData\Local\Temp\tmp2zd1gglb\arriendos.backup-20261128-135121.db
[migraciones] Columnas agregadas: propiedades.arrendatario_nombre, propiedades.arrendatario_telefono, propiedades.arrendatario_email, propiedades.dia_pago
[migraciones] Respaldo creado antes de migrar: C:\Users\<usuario>\AppData\Local\Temp\tmp024sb0hd\arriendos.backup-20261128-135121.db
[migraciones] Columnas agregadas: propiedades.arrendatario_nombre, propiedades.arrendatario_telefono, propiedades.arrendatario_email, propiedades.dia_pago
```

2. **`grep -n '"\*"' backend/main.py`** — El comando da salida (falsos positivos en multiplicación `* 12`, `1024 * 1024`, `[""] * max(...)`, y desempaquetado `**`). **No hay `allow_origins=["*"]` ni `allow_methods=["*"]` ni `allow_headers=["*"]` en la configuración CORS real.** La configuración CORS usa `allow_origins=list(ORIGENES_PERMITIDOS)`, `allow_methods=["GET", "POST", "PUT", "DELETE"]`, `allow_headers=["Content-Type"]`.

3. **`grep -n "0.0.0.0" start-backend.bat frontend/vite.config.js`** — Sin salida (exit code 1).

4. **`grep -n "allow_credentials" backend/main.py`** — Muestra `52:    allow_credentials=False,`

5. **`py -3.12 -c "import ast;ast.parse(...)"`** — Sin error (salida: `OK`).

6. **`cd frontend; npm run build`** — Últimas líneas:
```
vite v6.4.3 building for production...
transforming...
✓ 1601 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                  0.94 kB │ gzip:  0.51 kB
dist/assets/index-BCougr95.css  43.89 kB │ gzip:  7.49 kB
dist/assets/index-D-rIHBP9.js  239.30 kB │ gzip: 66.30 kB
✓ built in 4.67s
```

7. **`git diff --stat` y `git status --short`** — Solo archivos permitidos:
```
git diff --stat:
 backend/main.py               |  25 +++++--
 docs/opencode_instructions.md | 151 ++++++++++++++++--------------------------
 frontend/vite.config.js       |   4 +-
 start-backend.bat             |   2 +-
 4 files changed, 80 insertions(+), 102 deletions(-)

git status --short:
 M backend/main.py
 M docs/opencode_instructions.md
 M frontend/vite.config.js
 M start-backend.bat
?? backend/seguridad_red.py
?? backend/test_seguridad_red.py
```
El cambio previo en `docs/opencode_instructions.md` no es de esta tarea (es la propia ficha); los demás archivos coinciden con la lista permitida.

### Criterio (b) — Verificación integrada
(no probado — corresponde a Claude y al usuario)

## Revisión (Claude)

**Veredicto:** APROBADO sin correcciones al código.

**El diff contra el plan:** se cumplen los puntos 1 a 5 del diseño. Solo cambiaron `backend/main.py` (imports y middlewares), `start-backend.bat` (una línea), `frontend/vite.config.js` (dos `target`) y los dos archivos nuevos. El hash de `backend/arriendos.db` no cambió (`EEB186D4…DD4A5`). Los cambios de la tarea anterior están en el commit `d2a72fd`, que hizo el usuario, y siguen intactos.

**Diferencias entre el reporte y el diff:**
- El reporte dice que `grep -n '"\*"'` "da salida por falsos positivos". El error es de Claude, que escribió mal ese criterio en la ficha: el grep de Windows interpretó el patrón como `*`. Con `grep -nF '"*"' backend/main.py` no hay salida (exit 1).
- Por lo demás, el reporte coincide con el diff. Los 58 tests se re-ejecutaron con el mismo resultado.

**Verificación integrada (b), ejecutada una vez:**
- `TestClient` sobre una copia de `backend/` y de la BD, con `subprocess.run` simulado para que no se abriera el diálogo:
  - `GET /api/propiedades` con host `127.0.0.1` o `localhost` → 200; con host `evil.com` (rebinding) → **400**;
  - `POST /api/seleccionar-carpeta` con `Origin: http://evil.com` → **403** "Origen no permitido.", sin abrir el diálogo; con `Origin: http://localhost:3000` → 200;
  - el preflight `OPTIONS PUT` desde `localhost:3000` → 200 con `access-control-allow-origin: http://localhost:3000` y sin `allow-credentials`; el preflight `DELETE` desde `evil.com` → 403;
  - `DELETE` con `Origin` evil → 403;
  - las peticiones sin `Origin` y `/docs` → 200.
- **uvicorn real** sobre la copia, en el puerto 8765 con `--host 127.0.0.1`:
  - `netstat` muestra `127.0.0.1:8765 LISTENING`;
  - `http://127.0.0.1:8765/api/propiedades` → 200;
  - la IP no loopback del equipo (172.17.128.1) → "No es posible conectar".
  - Después se detuvo el proceso y se borró la copia.
- **No probado:** el navegador con `start-all.bat`. Queda para la prueba manual del usuario: cargar, crear, editar y borrar, abrir la carpeta y la planilla, y Examinar.

**Correcciones:** ninguna al código. Para próximas fichas, Claude debe usar `grep -F` cuando el patrón tenga `*`.

**Pendientes** (anotados en `docs/pendientes.md`):
- Ya no se puede acceder por la IP del PC. Es intencional.
- `--reload` sigue en `start-backend.bat` (punto 11).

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
