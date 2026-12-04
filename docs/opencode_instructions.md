# Ficha OpenCode — Tarea 10: Instalador para Windows (entrega 1.0)

> Fichas anteriores en `docs/historial/` (la anterior es `tarea9_arranque_interfaz.md`). Pedido del usuario: un `Setup.exe` que deje la app lista en el PC de su cliente, sin instalar Python ni Node.
>
> **Decisiones del usuario (2026-12-04):**
> - La app se abre en una **pestaña del navegador**, sin ventanas de consola visibles.
> - El **puerto se elige solo**.
> - Se empaqueta **como carpeta** (PyInstaller *onedir*) dentro de un instalador Inno Setup.
> - No hay firma digital: el usuario ayuda a su cliente con el aviso de SmartScreen.
> - El cliente parte **sin datos**.
> - Las actualizaciones se instalan encima y conservan los datos.
>
> Se divide en **cuatro entregas**, cada una en su propio worktree creado desde `claude-dev`:
> - **10a (backend): rutas de datos y frontend compilado.** En paralelo con 10b y 10d.
> - **10b (frontend):** URL relativa en producción y "latido".
> - **10c (backend): lanzador, puerto automático y apagado por inactividad.** Empieza **después** de que Claude integre la 10a.
> - **10d (empaquetado):** configuración de PyInstaller, script de Inno Setup y `build.bat`.

## Contexto mínimo
- Backend FastAPI en `backend/main.py`. Las funciones puras van en módulos sin dependencias y se prueban con `unittest`: `py -3.12 -m unittest discover` desde `backend/`, sin importar `main`. Lee `docs/software_analisis.md`, secciones 3 y 5.
- Hoy los datos viven junto al código: `backend/arriendos.db` (en `database.py`, `DB_PATH = BASE_DIR / 'arriendos.db'`) y `backend/uploads/` (`main.py`, `UPLOAD_DIR = BASE_DIR / "uploads"`, con `contratos/`, `portadas/` y `planillas/`). La migración (`migraciones.py`) deja el respaldo junto a la BD.
- `POST /api/seleccionar-carpeta` ejecuta `[sys.executable, "selector_carpeta.py", ruta]` y lee el JSON de la última línea de stdout. Empaquetado no hay `python` ni `.py`: `sys.executable` es `GestorInmobiliario.exe`.
- `seguridad_red.py` acepta como `Origin` solo `localhost`/`127.0.0.1` en los puertos 3000 y 8000. Con el puerto automático, la página se sirve desde `http://127.0.0.1:<puerto>`, y los `POST` del propio navegador llevan ese `Origin`.
- Frontend: `services/api.js` usa `API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'`. `npm run build` genera `frontend/dist/`.

## Cómo funcionará la app instalada (visión general)
1. El acceso directo abre `GestorInmobiliario.exe`, sin consola.
2. El lanzador (10c):
   - si ya hay una instancia viva, solo abre el navegador en su URL;
   - si no, elige un puerto libre, arranca uvicorn **en el mismo proceso** y abre `http://127.0.0.1:<puerto>/`.
3. FastAPI sirve la API, `/uploads` y el frontend compilado (10a), todo en el mismo origen.
4. La página envía un "latido" cada 20 s (10b). Si deja de llegar porque se cerró la pestaña, el servidor se apaga solo (10c).
5. Los datos van a `%LOCALAPPDATA%\GestorInmobiliario\` (10a), fuera de la carpeta del programa, así que una reinstalación no los borra.
6. En desarrollo (`start-backend.bat` y `start-frontend.bat`) todo sigue funcionando como hoy: datos en `backend/` y puertos 3000/8000.

---

## 10a — Backend: rutas de datos, frontend compilado y selector

### Diseño
1. **`backend/rutas.py`** (nuevo; solo `os`, `sys` y `pathlib`; no importa `main` ni `fastapi`):
   ```python
   APP_NOMBRE = "GestorInmobiliario"
   def empaquetado() -> bool                      # getattr(sys, "frozen", False)
   def carpeta_datos(entorno=None, frozen=None, base_backend=None) -> Path
   def preparar_carpeta_datos(entorno=None, frozen=None, base_backend=None) -> Path
   def carpeta_frontend(frozen=None, meipass=None, base_backend=None) -> Optional[Path]
   def comando_selector(ruta_inicial, archivo_salida, frozen=None, ejecutable=None, base_backend=None) -> list
   ```
   Los parámetros en `None` toman su valor real: `os.environ`, `empaquetado()`, `Path(__file__).resolve().parent`, `getattr(sys, "_MEIPASS", None)` y `sys.executable`. Existen para poder probar las funciones.
   - **`carpeta_datos`**, en este orden:
     1. si `entorno["GESTOR_DATA_DIR"]` existe y no está vacío → `Path(ese valor)`;
     2. si `frozen` → `Path(entorno["LOCALAPPDATA"]) / APP_NOMBRE`; si falta `LOCALAPPDATA` → `Path.home() / "AppData" / "Local" / APP_NOMBRE`;
     3. si no → `base_backend` (el comportamiento actual en desarrollo).

     No crea nada.
   - **`preparar_carpeta_datos`:** llama a `carpeta_datos`, crea la carpeta y `uploads/contratos`, `uploads/portadas` y `uploads/planillas` (`mkdir(parents=True, exist_ok=True)`) y devuelve la carpeta.
   - **`carpeta_frontend`:** si `frozen` → `Path(meipass) / "frontend_dist"`; si no → `base_backend.parent / "frontend" / "dist"`. Devuelve la ruta **solo si** contiene `index.html`; si no, devuelve `None`.
   - **`comando_selector`:**
     - si `frozen` → `[ejecutable, "--seleccionar-carpeta"]`; si no → `[ejecutable, str(base_backend / "selector_carpeta.py")]`;
     - en los dos casos se agrega `ruta_inicial` si no está vacía, y al final `"--salida", str(archivo_salida)`.
2. **`backend/selector_carpeta.py`:** se puede ejecutar con un archivo de salida (empaquetado no hay stdout).
   - Agrega `def main(argv: list) -> int`. Con `argparse` recibe `ruta_inicial` (posicional opcional, `nargs="?"`) y `--salida` (opcional). Llama a `seleccionar_carpeta(ruta_inicial)`.
   - Si viene `--salida`, escribe el JSON en ese archivo (UTF-8). En los dos casos, si `sys.stdout` no es `None`, lo imprime también. Devuelve 0.
   - El bloque `if __name__ == "__main__":` pasa a ser `sys.exit(main(sys.argv[1:]))`.
   - **No cambies** `normalizar_ruta_inicial`, `ruta_por_defecto` ni `seleccionar_carpeta`.
3. **`backend/database.py`:** `DB_PATH = preparar_carpeta_datos() / 'arriendos.db'`. Importa desde `rutas`. Mantén `BASE_DIR` si algo lo usa.
4. **`backend/main.py`** (cambios puntuales):
   - `UPLOAD_DIR = carpeta_datos() / "uploads"`, importada desde `rutas` (la carpeta ya la creó `database.py`; deja los `mkdir` existentes). `BASE_DIR` se mantiene.
   - En `seleccionar_carpeta_endpoint`:
     - crea un archivo temporal con `tempfile.mkstemp(suffix=".json")` y cierra el descriptor;
     - ejecuta `subprocess.run(comando_selector(ruta_inicial, archivo), capture_output=True, text=True, timeout=600)`;
     - si `returncode == 0`, lee el JSON **del archivo**; si está vacío o no es JSON, responde el mismo 500 "Respuesta inesperada del selector de carpetas";
     - borra el archivo en un `finally`, sin fallar si ya no existe.

     Mantén los mensajes, el 504 por timeout y el manejo de `OSError`.
   - **Al final del archivo**, después de todas las rutas:
     ```python
     # Frontend compilado (solo si existe frontend/dist o la app está empaquetada)
     FRONTEND_DIR = carpeta_frontend()
     if FRONTEND_DIR is not None:
         app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
     ```
     Tiene que quedar **después** de todos los `@app.get/post/...` y del mount de `/uploads`, para no tapar la API.
5. **Tests:**
   - **`backend/test_rutas.py`** (nuevo). Usa `tempfile.mkdtemp()` y diccionarios como `entorno`:
     - `GESTOR_DATA_DIR` gana sobre `frozen`;
     - `GESTOR_DATA_DIR=""` se ignora;
     - con `frozen=True` y `LOCALAPPDATA=X` → `X/GestorInmobiliario`;
     - con `frozen=True` y sin `LOCALAPPDATA` → termina en `AppData/Local/GestorInmobiliario`;
     - con `frozen=False` → `base_backend`;
     - `preparar_carpeta_datos` crea las 3 subcarpetas de `uploads`;
     - `carpeta_frontend`: `None` sin `index.html`; la ruta correcta con `index.html`, tanto empaquetado (`meipass`) como en desarrollo (`base_backend.parent/frontend/dist`);
     - `comando_selector`: los 4 casos (empaquetado o no, con o sin ruta), comparando la lista completa.
   - **`backend/test_selector_carpeta.py`:** agrega tests de `main` que reemplazan `seleccionar_carpeta` con `unittest.mock.patch` (no deben abrir el diálogo):
     - con `--salida` escribe `{"ruta": ...}` en el archivo y devuelve 0;
     - sin `--salida` no falla;
     - `ruta_inicial` le llega a `seleccionar_carpeta`.

### Archivos permitidos (10a)
`backend/rutas.py` (nuevo), `backend/test_rutas.py` (nuevo), `backend/selector_carpeta.py`, `backend/test_selector_carpeta.py`, `backend/database.py`, `backend/main.py`. Informe en `Reporte_10a.md`, en la raíz del worktree.

### Fuera de alcance (10a)
`seguridad_red.py`, el puerto, el latido y el lanzador (son de la 10c), `migraciones.py`, el frontend y los scripts `.bat`.

### Criterios de aceptación (10a)
**(a) Los verifica OpenCode** (desde `backend/`):
- `py -3.12 -m unittest discover` pasa todo: los 109 tests actuales más los nuevos.
- `py -3.12 -m py_compile rutas.py database.py main.py selector_carpeta.py` no da errores.
- Grep: `BASE_DIR / 'arriendos.db'` ya no aparece en `database.py`; `app.mount("/", ` aparece **después** de la última línea `@app.` en `main.py` (muestra los números de línea); `comando_selector(` aparece en `main.py`.

**(b) Los verifica Claude:** con `GESTOR_DATA_DIR` apuntando a una carpeta temporal y `frontend/dist` compilado, uvicorn sirve `/` (el `index.html`), `/api/propiedades` y `/uploads/...`. La BD se crea en la carpeta temporal y no en `backend/`.

---

## 10b — Frontend: URL relativa en producción y latido

### Diseño
1. **`frontend/src/services/api.js`:**
   - `const API_BASE_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:8000');`, con el comentario `// En producción el backend sirve el frontend: mismo origen, rutas relativas.`
   - Agrega:
     ```js
     /** Avisa al servidor que la pestaña sigue abierta. Nunca lanza errores. */
     export async function enviarLatido() {
       try {
         const response = await fetch(`${API_BASE_URL}/api/latido`, { method: 'POST' });
         return response.ok;
       } catch {
         return false;
       }
     }
     ```
2. **`frontend/src/App.jsx`:** un `useEffect` nuevo, con dependencias `[]`, que:
   - llama a `enviarLatido()` al montar;
   - crea un `setInterval(enviarLatido, 20000)`;
   - agrega un listener de `visibilitychange` que llama a `enviarLatido()` cuando `document.visibilityState === 'visible'`;
   - en el cleanup limpia el intervalo y quita el listener.

   Importa `enviarLatido` junto a los demás imports de `./services/api`. Cambia el mensaje de error de la línea ~67 a `"No se pudo conectar con el servidor. Si cerraste la aplicación, ábrela de nuevo desde el acceso directo Gestor Inmobiliario."`. No toques nada más.
3. **`frontend/.env.example`:** cambia el comentario a `# URL base del Backend FastAPI (solo en desarrollo; la versión compilada usa el mismo origen)`. La variable no cambia.

### Archivos permitidos (10b)
`frontend/src/services/api.js`, `frontend/src/App.jsx`, `frontend/.env.example`. Informe en `Reporte_10b.md`.

### Fuera de alcance (10b)
El backend (el endpoint `/api/latido` lo crea la 10c; mientras no exista, el 404 se ignora), `vite.config.js`, `package.json` (**no agregues dependencias**) y los demás componentes.

### Criterios de aceptación (10b)
**(a) Los verifica OpenCode** (desde `frontend/`; ejecuta `npm ci` una vez):
- `node --test src/utils/` → 0 fallos.
- `npm run build` termina sin errores, y `grep -c "localhost:8000" dist/assets/*.js` da **0**: en producción no queda la URL fija.
- `git diff --stat` muestra solo los 3 archivos.

**(b) Los verifica Claude:** con el backend sirviendo `dist`, la app carga y lista propiedades desde `http://127.0.0.1:<puerto>/`, y en desarrollo (`localhost:3000`) sigue funcionando.

---

## 10c — Lanzador, puerto automático y apagado por inactividad
**Empieza cuando Claude integre la 10a:** usa `rutas.py`. Tu worktree ya la incluye.

### Diseño
1. **`backend/arranque.py`** (nuevo; solo stdlib; no importa `main` ni `fastapi`):
   ```python
   class RegistroActividad:          # thread-safe (threading.Lock)
       def __init__(self, reloj=time.monotonic)
       def registrar(self) -> None   # guarda reloj() como último latido
       @property
       def ultimo(self) -> Optional[float]
   ACTIVIDAD = RegistroActividad()   # instancia compartida por main y el lanzador

   ESPERA_INICIAL = 180      # s sin ningún latido desde el arranque → apagar
   ESPERA_SIN_LATIDO = 150   # s desde el último latido → apagar (los navegadores frenan los timers de las pestañas en segundo plano)

   def debe_cerrar(ahora, inicio, ultimo, espera_inicial=ESPERA_INICIAL, espera_sin_latido=ESPERA_SIN_LATIDO) -> bool
       # ultimo None → ahora - inicio > espera_inicial ; si no → ahora - ultimo > espera_sin_latido
   def puerto_libre(host="127.0.0.1") -> int        # bind a (host, 0), lee el puerto y cierra el socket
   def leer_instancia(archivo: Path) -> Optional[dict]
       # JSON {"puerto": int, "pid": int}; None si no existe, no es JSON o el puerto no es un int de 1 a 65535
   def escribir_instancia(archivo: Path, puerto: int, pid: int) -> None
   def instancia_responde(puerto: int, timeout=2.0) -> bool
       # POST http://127.0.0.1:{puerto}/api/latido con urllib; True solo si responde 200 y el JSON trae "app" == "GestorInmobiliario"; cualquier excepción → False
   ```
2. **`backend/seguridad_red.py`:**
   - `def leer_puerto(valor: Optional[str]) -> Optional[int]`: entero de 1 a 65535, o `None` si es inválido, vacío o `None`.
   - `origen_permitido(origin, puerto_propio: Optional[int] = None)`: además de lo actual, si `puerto_propio` no es `None` acepta exactamente `http://127.0.0.1:{puerto_propio}` y `http://localhost:{puerto_propio}`.
   - **No cambies** `ORIGENES_PERMITIDOS` ni `HOSTS_PERMITIDOS`.
3. **`backend/main.py`:**
   - `PUERTO_PROPIO = leer_puerto(os.environ.get("GESTOR_PUERTO"))`, junto a los imports de `seguridad_red`. El middleware `verificar_origen` pasa a llamar a `origen_permitido(origin, PUERTO_PROPIO)`.
   - Endpoint nuevo, **antes** del mount del frontend:
     ```python
     @app.post("/api/latido")
     def latido():
         """La pestaña abierta avisa que sigue en uso (ver arranque.py)."""
         ACTIVIDAD.registrar()
         return {"ok": True, "app": "GestorInmobiliario"}
     ```
4. **`backend/lanzador.py`** (nuevo): es el punto de entrada del `.exe`.
   - **Modo selector:** si `sys.argv[1:2] == ["--seleccionar-carpeta"]`, hace `from selector_carpeta import main as selector_main` y `sys.exit(selector_main(sys.argv[2:]))`. **No** arranca el servidor.
   - **Registro:**
     - `datos = rutas.preparar_carpeta_datos()`;
     - si `sys.stdout` o `sys.stderr` son `None` (exe sin consola), los redirige a `datos / "gestor.log"` (`open(..., "a", encoding="utf-8", buffering=1)`);
     - escribe una línea con fecha al iniciar.
   - **Instancia única:**
     - `archivo = datos / "instancia.json"`;
     - si `leer_instancia(archivo)` devuelve datos e `instancia_responde(puerto)` → `webbrowser.open(f"http://127.0.0.1:{puerto}/")` y sale con 0.
   - **Arranque:**
     - `puerto = puerto_libre()`; `os.environ["GESTOR_PUERTO"] = str(puerto)`, **antes** de importar `main`;
     - luego `import main` y `import uvicorn`;
     - `config = uvicorn.Config(main.app, host="127.0.0.1", port=puerto, log_level="info")`; `servidor = uvicorn.Server(config)`;
     - se lanza un hilo daemon `vigilar(servidor, puerto, archivo)`;
     - se ejecuta `servidor.run()` en el hilo principal;
     - en un `finally` borra `instancia.json` si su `puerto` es el nuestro.
   - **`vigilar`:**
     - espera hasta 30 s a que `servidor.started` sea verdadero; si no arranca, termina;
     - escribe `instancia.json` con `os.getpid()` y abre el navegador en `http://127.0.0.1:{puerto}/`;
     - cada 5 s, si `debe_cerrar(time.monotonic(), inicio, ACTIVIDAD.ultimo)`, pone `servidor.should_exit = True` y termina.
   - En desarrollo funciona igual: `py -3.12 lanzador.py` desde `backend/` usa `frontend/dist` si existe.
5. **Tests** (nuevo `backend/test_arranque.py`, y agrega casos a `backend/test_seguridad_red.py`):
   - `RegistroActividad` con un reloj falso;
   - `debe_cerrar`: sin latido, antes y después de `espera_inicial`; con latido, antes y después de `espera_sin_latido`;
   - `puerto_libre` devuelve un int de 1024 a 65535, y se puede hacer `bind` a ese puerto justo después;
   - `leer_instancia`: archivo inexistente, JSON roto, puerto inválido y caso válido (`escribir_instancia` → `leer_instancia` devuelve lo mismo);
   - `instancia_responde` en un puerto sin servidor → `False`;
   - `leer_puerto`: `"8765"` → 8765; `None`, `""`, `"0"`, `"70000"` y `"abc"` → `None`;
   - `origen_permitido` con `puerto_propio=8765` acepta `http://127.0.0.1:8765` y `http://localhost:8765`, y rechaza `http://127.0.0.1:8766`; sin `puerto_propio`, los casos actuales no cambian.

### Archivos permitidos (10c)
`backend/arranque.py` (nuevo), `backend/test_arranque.py` (nuevo), `backend/lanzador.py` (nuevo), `backend/seguridad_red.py`, `backend/test_seguridad_red.py`, `backend/main.py`. Informe en `Reporte_10c.md`.

### Fuera de alcance (10c)
`rutas.py`, `selector_carpeta.py`, `database.py`, el frontend y el empaquetado.

### Criterios de aceptación (10c)
**(a) Los verifica OpenCode** (desde `backend/`):
- `py -3.12 -m unittest discover` pasa todo.
- `py -3.12 -m py_compile arranque.py lanzador.py main.py seguridad_red.py` no da errores.
- **No ejecutes `lanzador.py`:** abre el navegador y deja un servidor corriendo.

**(b) Los verifica Claude:** `lanzador.py` con `GESTOR_DATA_DIR` temporal:
- elige un puerto, sirve la app y escribe `instancia.json`;
- una segunda ejecución no levanta otro servidor;
- el servidor se apaga sin latidos;
- un `POST` con `Origin: http://127.0.0.1:<puerto>` no da 403.

---

## 10d — Empaquetado: PyInstaller, Inno Setup y `build.bat`

### Diseño
1. **`backend/requirements-build.txt`** (nuevo):
   ```
   -r requirements.txt
   pyinstaller==6.22.3
   ```
2. **`packaging/gestor.spec`** (nuevo; spec de PyInstaller; rutas relativas a `SPECPATH`):
   - `raiz = os.path.abspath(os.path.join(SPECPATH, '..'))`;
   - `Analysis([os.path.join(raiz, 'backend', 'lanzador.py')], pathex=[os.path.join(raiz, 'backend')], datas=[(os.path.join(raiz, 'frontend', 'dist'), 'frontend_dist')], hiddenimports=[...])`;
   - `hiddenimports` incluye `main`, `selector_carpeta`, `uvicorn.logging`, `uvicorn.loops.auto`, `uvicorn.protocols.http.auto`, `uvicorn.protocols.websockets.auto`, `uvicorn.lifespan.on` y `multipart`; además, `collect_submodules('uvicorn')` de `PyInstaller.utils.hooks`;
   - `excludes=['pytest']`;
   - `EXE(..., name='GestorInmobiliario', console=False, icon=os.path.join(raiz, 'multimedia', 'icon.ico'), exclude_binaries=True)`;
   - `COLLECT(..., name='GestorInmobiliario')`: modo carpeta (*onedir*), **no** *onefile*.
3. **`packaging/instalador.iss`** (nuevo; Inno Setup 6):
   - `#define AppVersion "1.0.0"`;
   - `AppId={{7D3F2A91-5C4E-4B8A-9E61-2F0C8D4B7A13}` (fijo: permite instalar encima en las actualizaciones);
   - `AppName=Gestor Inmobiliario`, `AppVersion={#AppVersion}`, `AppPublisher=MaikAF`;
   - `DefaultDirName={autopf}\Gestor Inmobiliario`, `DefaultGroupName=Gestor Inmobiliario`;
   - `PrivilegesRequired=lowest`: se instala para el usuario sin pedir permisos de administrador, en `%LOCALAPPDATA%\Programs`;
   - `OutputDir=Output`, `OutputBaseFilename=GestorInmobiliario-Setup-{#AppVersion}`;
   - `SetupIconFile=..\multimedia\icon.ico`, `UninstallDisplayIcon={app}\GestorInmobiliario.exe`;
   - `Compression=lzma2`, `SolidCompression=yes`, `WizardStyle=modern`, `CloseApplications=yes`;
   - `[Languages]`: `Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"`;
   - `[Tasks]`: `Name: "desktopicon"; Description: "Crear un acceso directo en el escritorio"; GroupDescription: "Accesos directos:"` (marcada por defecto);
   - `[Files]`: `Source: "dist\GestorInmobiliario\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs`;
   - `[Icons]`: `{group}\Gestor Inmobiliario` y `{autodesktop}\Gestor Inmobiliario` (con `Tasks: desktopicon`) → `{app}\GestorInmobiliario.exe`; más `{group}\Desinstalar Gestor Inmobiliario` → `{uninstallexe}`;
   - `[Run]`: `Filename: "{app}\GestorInmobiliario.exe"; Description: "Abrir Gestor Inmobiliario"; Flags: nowait postinstall skipifsilent`;
   - **Sin** `[UninstallDelete]` sobre los datos: `%LOCALAPPDATA%\GestorInmobiliario` se conserva al desinstalar. Agrega un comentario que lo explique.
4. **`build.bat`** (nuevo, en la raíz; mensajes sin tildes; mismo estilo que `install.bat`, con `goto` a etiquetas y sin paréntesis dentro de bloques `if`):
   1. `cd /d "%~dp0"`;
   2. si no existe `backend\venv\Scripts\python.exe` → mensaje "Ejecuta install.bat primero." y sale con 1;
   3. `backend\venv\Scripts\python.exe -m pip install -r backend\requirements-build.txt`;
   4. `pushd frontend`, `call npm run build`, `popd`;
   5. `backend\venv\Scripts\python.exe -m PyInstaller --noconfirm --clean --distpath packaging\dist --workpath packaging\build packaging\gestor.spec`;
   6. busca `ISCC.exe`, primero en `%LOCALAPPDATA%\Programs\Inno Setup 6\` y después en `%ProgramFiles(x86)%\Inno Setup 6\`; si no está → mensaje "No se encontro Inno Setup 6. Instalalo con: winget install JRSoftware.InnoSetup" y sale con 1;
   7. `"%ISCC%" packaging\instalador.iss`;
   8. al final: `Instalador generado en packaging\Output\` y `pause`.

   Cada paso usa `if errorlevel 1` para ir a `:error`, con `Error en el paso: ...`.
5. **`.gitignore`:** agrega `packaging/dist/`, `packaging/build/` y `packaging/Output/`.

### Archivos permitidos (10d)
`backend/requirements-build.txt`, `packaging/gestor.spec`, `packaging/instalador.iss` y `build.bat` (todos nuevos), y `.gitignore`. Informe en `Reporte_10d.md`.

### Fuera de alcance (10d)
Cualquier `.py` del backend, el frontend y la documentación. `lanzador.py` todavía no existe en tu worktree (lo hace la 10c): no lo crees.

### Criterios de aceptación (10d)
**(a) Los verifica OpenCode:**
- `py -3.12 -c "import ast; ast.parse(open('packaging/gestor.spec').read())"` no da errores.
- Grep: `console=False`, `COLLECT(` y `frontend_dist` aparecen en el spec; `PrivilegesRequired=lowest`, el `AppId` y `Spanish.isl` aparecen en el `.iss`; `call npm run build` aparece en `build.bat`.
- Smoke test de `build.bat` en tu worktree, que no tiene venv: `echo.| cmd /c build.bat` muestra "Ejecuta install.bat primero." y termina con código 1.
- **No ejecutes** PyInstaller ni ISCC: Claude genera el instalador cuando estén las 4 entregas.

**(b) Los verifica Claude:**
- `build.bat` genera `packaging\Output\GestorInmobiliario-Setup-1.0.0.exe`;
- el instalador, sobre un usuario o carpeta de prueba, crea los accesos directos y la app abre en el navegador;
- desinstalar conserva `%LOCALAPPDATA%\GestorInmobiliario`.

---

## Instrucciones para OpenCode
- Haz **solo la entrega que te asignaron** (10a, 10b, 10c o 10d). Trabaja en tu worktree; no toques `C:\dev\gestor-arriendos` directamente.
- Antes de empezar, ejecuta `git log -1 --oneline` y anota la base en tu Reporte.
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes** `uvicorn`, `lanzador.py`, `npm run dev`, PyInstaller, ISCC ni ningún `.bat` (salvo el smoke test que indica tu entrega). No importes `backend/main.py` en los tests.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff`, `git log` y `git show HEAD:<ruta>`.
- No toques `backend/arriendos.db`, `backend/uploads/` ni `frontend/.env`.
- Edita con cambios puntuales: no reescribas archivos completos, salvo los nuevos.
- Copia los nombres y mensajes textualmente desde esta ficha. En los `.bat`, escríbelos sin tildes.
- Escribe tu `Reporte_<entrega>.md` en la raíz del worktree con evidencia: base, archivos tocados, y la salida real de cada comando de los criterios (a). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` **con el dispatchId** y un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)
### 10a
El worker `ctx_c96588529c6b` trabajó en el worktree `tarea10a` sobre `a345ce8`. **Terminó sin enviar `worker_done`**; Claude revisó su worktree directamente. Informe en `Reporte_10a.md`.

### 10b
El worker `ctx_eff895a57006` trabajó en el worktree `tarea10b` sobre `a345ce8` y terminó con `worker_done`. Informe:
- 3 archivos;
- 84 tests OK;
- build OK;
- 0 apariciones de `localhost:8000` en `dist`.

### 10c
El worker `ctx_5d531deae495` trabajó en el worktree `tarea10c` sobre `09928af`. **Terminó sin enviar `worker_done`**; Claude revisó su worktree directamente. Informe en `Reporte_10c.md`.

### 10d
El worker `ctx_36c648db932a` trabajó en el worktree `tarea10d` sobre `a345ce8` y terminó con `worker_done`. Informe:
- `ast.parse` del spec OK;
- greps OK;
- smoke test de `build.bat` sin venv OK.

## Revisión (Claude)
### 10b — 2026-12-04
- **Veredicto: aprobada.** Son 3 archivos (+31/−4) y el diff coincide con la ficha. Integrada sin cambios.

### 10d — 2026-12-04
- **Veredicto: aprobada con correcciones.** Corregí, entre otras cosas:
  1. `gestor.spec` redefinía `SPECPATH` con `__file__`, que no existe al ejecutar un spec (`NameError`).
  2. Los `hiddenimports` de uvicorn se agregaban **después** de `Analysis`, así que no tenían efecto.
  3. `EXE` recibía `binaries` y `datas`, y `COLLECT` recibía `a.scripts`: no era la estructura de *onedir*.
  4. Usaba `upx=True`, que aumenta los falsos positivos del antivirus.
  5. `instalador.iss` definía el `AppId` pero **no lo usaba** en `[Setup]` (sin él, las actualizaciones no reemplazan a la versión anterior), y la tarea del Escritorio tenía `unchecked`.
  6. `build.bat` tenía saltos de línea LF, no hacía `pause` en los errores y tenía un `popd` duplicado.
- **Corrección de Claude:** reescribí `gestor.spec` y `build.bat` (CRLF, `goto` y `pause`), y en el `.iss` agregué `AppId={#AppId}` y quité `unchecked`.

### 10a — 2026-12-04
- **Veredicto: aprobada.** Son 4 archivos modificados y 2 nuevos, sobre la base correcta. `unittest` pasa 125 tests (109 + 16).
- **Desviación aceptada:** reescribió `test_selector_carpeta.py` completo y le quitó docstrings y comentarios. Conserva los 11 tests anteriores (comparé los nombres) y agrega 4.
- **Commit WIP local `09928af`** (10a, 10b y 10d), para que la 10c partiera con `rutas.py`. Sin push.

### 10c — 2026-12-04
- **Veredicto: aprobada parcialmente; Claude reescribió `lanzador.py`.**
  - **Correctos:** `arranque.py`, `seguridad_red.py` (`leer_puerto` y `puerto_propio`), sus tests y el endpoint `/api/latido`. Agregué `"ok": True` a la respuesta del latido.
  - **`lanzador.py` no seguía la ficha y no habría funcionado empaquetado:**
    - ejecutaba `python -m uvicorn` como **subproceso**: en el `.exe` no hay `python`, y como el latido se registraba en otro proceso, el servidor se habría apagado a los 3 minutos aunque la pestaña siguiera abierta;
    - exigía `GESTOR_DATA_DIR`;
    - no tenía el modo `--seleccionar-carpeta`;
    - no abría el navegador;
    - no redirigía stdout/stderr a `gestor.log` (un `.exe` sin consola los tiene en `None`).

    Lo escribí según el diseño de la ficha.

### Verificación integrada (b), ejecutada una vez por Claude
| Prueba | Resultado |
|---|---|
| `unittest discover` (backend) | `Ran 151 tests … OK` |
| `npm run build` | OK; `localhost:8000` no aparece en `dist/assets/*.js` |
| uvicorn con `GESTOR_DATA_DIR` temporal (10a) | `/` sirve `index.html`; `/api/propiedades` y `/docs` dan 200; la BD y `uploads/` se crean en la carpeta temporal, no en `backend/` |
| `lanzador.py` en desarrollo | Puerto libre (60013), `instancia.json`, `index` 200. Latido con `Origin` propio: 200; con otro puerto: 403. La segunda ejecución sale con 0 y no levanta otro servidor. La pestaña real cargó la app y envía latidos |
| `build.bat` | Exit 0 → `packaging\Output\GestorInmobiliario-Setup-1.0.0.exe` (21,9 MB) |
| `GestorInmobiliario.exe` empaquetado, con datos temporales | Arranca sin consola; sirve `index`; `/api/propiedades` devuelve `[]`; crea `arriendos.db`, `uploads/` y `gestor.log`. `--seleccionar-carpeta` deja el diálogo abierto (cerrado a mano) |
| `Setup.exe` silencioso en una carpeta de prueba, y desinstalación | Exit 0. Instala el exe, el desinstalador, el menú Inicio y la entrada en el registro (`{7D3F2A91…}_is1`). Al desinstalar, se borra todo |
| Apagado por inactividad | Después de que el usuario cerró las pestañas, las dos instancias (desarrollo y `.exe`) se apagaron solas: el log dice "Sin actividad del navegador: se apaga el servidor." (19:18:46 y 19:18:48), se borró `instancia.json`, los puertos 60013 y 51098 quedaron libres y no queda ningún proceso `GestorInmobiliario` |

**No probado por Claude:** "Examinar" completo desde la UI empaquetada, el asistente gráfico de instalación y SmartScreen en otro PC.

### Prueba manual (usuario) — pendiente
1. ~~**Apagado:** cerrar las pestañas de prueba.~~ Verificado por Claude el 2026-12-04.
2. **Instalador:** ejecuta `packaging\Output\GestorInmobiliario-Setup-1.0.0.exe` con doble clic. El asistente aparece en español, crea el acceso directo y abre la app en el navegador. La app queda vacía: es la carpeta de datos del cliente, `%LOCALAPPDATA%\GestorInmobiliario`.
3. **Uso:** crea una propiedad con portada y contrato, usa "Examinar…" (el diálogo debe abrirse) y vincula una planilla.
4. **Reabrir:** con la pestaña abierta, vuelve a pulsar el acceso directo: se abre otra pestaña de la misma instancia.
5. **Desinstalar** desde *Configuración → Aplicaciones*: `%LOCALAPPDATA%\GestorInmobiliario` sigue existiendo, con tus datos de prueba. Bórralo a mano si quieres dejar el PC limpio.
6. **En el PC del cliente:** "Windows protegió su PC" → Más información → Ejecutar de todas formas.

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
- Si un worker de OpenCode falla con `ECONNREFUSED`, el proxy de modelos OmniRoute (`localhost:20128`) está detenido. El supervisor lo inicia con `omniroute serve --daemon --no-open` y le pide al worker que retome con `orchestration send`.
- En los `.bat`, un `)` dentro de un `echo` que está en un bloque `if (...)` cierra el bloque antes de tiempo. Usa `goto` a una etiqueta, o escapa con `^)`. Ejecuta siempre el smoke test de un `.bat` con `echo.| cmd /c archivo.bat`.
- Los workers de OpenCode a veces terminan **sin `worker_done`** (escalación "stopped without reporting"). Revisa su worktree directamente: el trabajo suele estar completo.
- Los procesos que se lanzan con `subprocess` o con `python -m uvicorn` no existen dentro de un `.exe` de PyInstaller: todo lo que se ejecute empaquetado debe correr en el mismo proceso o volver a llamar a `sys.executable` con un argumento propio (como `--seleccionar-carpeta`).
