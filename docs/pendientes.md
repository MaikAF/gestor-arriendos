# Pendientes (hallazgos fuera de alcance)

## Seguridad (detectados en la revisión de la Tarea 1, 2026-11-26; insumo para la tarea "Análisis de seguridad")

- ~~**Datos personales en git:** `backend/arriendos.db`, `backend/uploads/planillas/*.xlsx` (llevan un nombre real en el nombre del archivo) y `frontend/.env` están en seguimiento en git. Hay que sacarlos del índice y agregarlos a `.gitignore`.~~ (hecho 2026-11-28: fuera del índice, siguen en el disco, y ahora ignorados.)
- ~~**Purga del historial (decisión del usuario):** los archivos anteriores siguen en los commits ya hechos y en el remoto. Para borrarlos hay que reescribir el historial (`git filter-repo ... --invert-paths` + `push --force`), y eso es irreversible. Ver `docs/analisis_seguridad.md`, hallazgo 1.~~ (hecho 2026-12-03: historial purgado y repositorio de GitHub creado de nuevo; ver `analisis_seguridad.md`, hallazgo 1.)
- ~~**`shell=True` con una ruta controlada por el usuario:** el respaldo de `abrir_hoja_calculo_local` en `backend/main.py:649` ejecuta `subprocess.Popen(["cmd","/c","start","",ruta], shell=True)`. La ruta viene de la BD y la escribe el usuario, así que hay riesgo de inyección de comandos.~~ (hecho 2026-11-28: se eliminó el respaldo y se valida la extensión al vincular y al abrir. Ficha en `docs/opencode_instructions.md`.)
- ~~**Exposición en red:** uvicorn escucha en `--host 0.0.0.0` (`start-backend.bat`) y el CORS permite `allow_origins=["*"]` con `allow_credentials=True`. Cualquier equipo de la LAN, o cualquier web abierta en el navegador, puede listar, borrar o editar propiedades y disparar la apertura de carpetas y archivos. Sugerencia: usar `127.0.0.1` y aceptar como origen solo `http://localhost:3000`.~~ (hecho 2026-11-28: `127.0.0.1`, CORS restringido y verificación de `Origin` y `Host`. Ver `docs/historial/seguridad23_red.md`.)
- ~~**Validación de rutas:** `ruta_local` (hoja de cálculo) y `carpeta_videos_local` aceptan cualquier ruta del disco, y `guardar_archivo` usa la extensión que envía el cliente sin validarla para portadas y contratos.~~ (descartado 2026-12-03: app de uso personal, no se consideran usos maliciosos.)
- ~~**Datos de prueba:** `Control_Arriendos_Ejemplo.xlsx` en la raíz. Revisar que no tenga datos reales.~~ (2026-12-03: el usuario confirmó que son ficticios.)

## Otros

- ~~**README duplicado:** `README.md` de la raíz aparece borrado (`D README.md`) y la documentación se movió a `docs/README.md`. Confirmar si es intencional.~~ (2026-12-03: intencional. GitHub muestra `docs/README.md` en la portada del repositorio cuando no hay README en la raíz, y su único enlace es relativo a `docs/`.)

## Detectados en la revisión de la Tarea 2 (2026-11-27)

- ~~**Ruta fija en `create-shortcut.ps1`:** `$ProjectDir = "C:\dev\gestor-arriendos"` está escrita a mano, y el `Gestor Inmobiliario.lnk` en seguimiento apunta ahí. Sugerencia: calcularla con `$PSScriptRoot` y sacar el `.lnk` del repositorio.~~ (hecho 2026-12-03, Tarea 9a: usa `$PSScriptRoot`, y el `.lnk` salió de git y está en `.gitignore`.)
- ~~**Sin script de instalación:** ningún script crea `backend\venv` ni ejecuta `npm install`. Un `install.bat` simplificaría el arranque desde cero.~~ (hecho 2026-12-03, Tarea 9a.)
- ~~**`start-backend.bat` no valida el venv:** si `backend\venv` no existe, falla con un error poco claro. Podría comprobarlo y mostrar un mensaje con la instrucción de instalación.~~ (hecho 2026-12-03, Tarea 9a.)

## Detectados en la revisión de la Tarea 3 (2026-11-27)

- ~~**Estilo de los campos de fecha en `EditPropertyModal`:** los demás inputs de ese modal usan `py-2.5 text-xs border-slate-200`, y `DateInput` usa el estilo de `NewPropertyModal` (`py-3 text-sm border-slate-300`), así que se ven un poco más grandes. Se podría agregar un prop `className` o `size` a `DateInput`.~~ (hecho 2026-12-03, Tarea 9b: prop `variant="edit"`.)
- **Sin tests de componentes React:** solo hay tests de funciones puras (`node:test`). Probar `DateInput` requeriría agregar Vitest y Testing Library.

## Detectados en la revisión de la Tarea 4 (2026-11-27)

- ~~**`POST /api/seleccionar-carpeta` se puede disparar desde fuera:**~~ (resuelto 2026-11-28 con la corrección de exposición en red) con CORS `*` y host `0.0.0.0`, cualquier página web abierta o cualquier equipo de la LAN puede hacer aparecer el diálogo en el PC. Va a la tarea de seguridad, junto con la restricción a `127.0.0.1` y al origen `localhost:3000`.
- **~~No se puede vaciar la carpeta al editar~~** **(descartado en la Tarea 5b):** el hallazgo era incorrecto. Si el campo queda vacío no se envía, el `PUT` recibe `None` y guarda `None`, así que la carpeta sí se desvincula.
- ~~**El diálogo puede quedar detrás del navegador:** `-topmost` ayuda, pero Windows puede negarle el foco a un proceso de fondo. Se avisa en la UI. Una mejora posible es `root.lift()` + `root.focus_force()` antes del diálogo.~~ (hecho 2026-12-03, Tarea 9a: `lift()` y `focus_force()`; falta confirmarlo en la prueba manual.)

## Proceso (incidente del 2026-11-27)

- **Los workers de OpenCode ejecutaron git destructivo en el working tree compartido** (`git stash` confirmado; también un `checkout` o `restore` probable). Sugerencias: (1) cada worker en su propio worktree (`--worktree new-child`); (2) hacer commits WIP en una rama antes de delegar; (3) evaluar si Orca u OpenCode pueden bloquear comandos `git` de escritura para los workers.

## Detectados en la revisión de la corrección de `shell=True` (2026-11-28)

- ~~**Mensaje desactualizado al subir planillas:** la rama `archivo` de `POST /api/hoja-calculo` acepta `.xlsm`, pero su mensaje dice "Debe ser .xlsx o .csv". Se podría reutilizar `validar_extension_planilla`.~~ (hecho 2026-11-30, Tarea 8a)
- ~~**Macros en `.xlsm`:** `os.startfile` abre el `.xlsm` en Excel, y Excel puede ejecutar macros si el usuario las habilita. Es el comportamiento esperado, pero conviene saberlo si se vincula una planilla de origen desconocido.~~ (descartado 2026-12-03: app de uso personal, no se consideran usos maliciosos.)
- ~~**Sin `python` en el PATH ni `backend\venv`:** solo funciona `py -3.12`, que tiene las dependencias; `py` usa 3.13 por defecto y no las tiene. `start-backend.bat` asume un venv que no existe (ver el pendiente de la Tarea 2).~~ (hecho 2026-12-03, Tarea 9a: `install.bat` usa `py -3.12` y crea `backend\venv`.)

## Detectados en la revisión de exposición en red (2026-11-28)

- **Abrir la app por la IP del PC ya no funciona:** si alguien entraba con `http://<ip-del-pc>:3000` (por ejemplo, desde otro dispositivo), ahora falla, porque el backend solo escucha en `127.0.0.1` y solo acepta los hosts `localhost` y `127.0.0.1`. El usuario dijo que no lo hace, así que es intencional. Si en el futuro se quiere usar desde otro dispositivo, hay que seguir la alternativa con token del punto 2 de `analisis_seguridad.md`.
- ~~**`--reload` sigue en `start-backend.bat`** (punto 11 del análisis): es para desarrollo y vigila los archivos. Se puede quitar para el uso diario.~~ (hecho 2026-12-03, Tarea 9a: se quitó; está en `start-backend-dev.bat`.)

## Descubrimientos en pruebas manuales:

- ~~El nombre del excel aparece como **aebbad35-ea5f-486e-b28b-b457ee6d0cb1_ARRIENDOS 2025 <nombre>.xlsx,** el cual no es su nombre de archivo y entorpece la vista.~~ (hecho 2026-11-30, Tarea 8a)
- ~~La opción examinar para la ruta de carpeta en PC tira error "There was an error parsing the body". Probablemente sea porque de inicio no apunta a ninguna ruta, que apunte como default al escritorio.~~ (hecho 2026-11-30, Tareas 8a y 8b: la causa era el multipart vacío)
- ~~La validación de monto del arriendo podría entorpecer si el precio no es redondeado, además es innecesario.~~ (hecho 2026-11-30, Tarea 8b: `step="1"`; se mantiene que sea mayor que 0)
- ~~Corregir archivo duplicado en carpeta Dev y carpeta Orca, que permanezca solo en dev de ser posible.~~ (hecho 2026-11-30: se borró `orca/workspaces/gestor-arriendos/ruffe` después de comprobar que todo estaba en `C:\dev`)


## Detectados en la revisión de la Tarea 7a (2026-11-29)

- ~~**`backend/arriendos.db` volvió a estar versionado en `main`:** el commit `47af0fb` ("Update arriendos.db") de `main` lo agregó de nuevo, y luego entró en el merge del PR #2. En `claude-dev` sigue fuera del índice. La BD tiene datos personales. Hay que sacarla de `main` y, si corresponde, sumarla a la purga del historial.~~ (hecho 2026-12-03: eliminado del historial de todas las ramas con la purga.)
- **`worktree new-child` parte de `main`, no de la rama actual:** el worker de la 7a trabajó sobre `main` (37e8d77), sin los commits de seguridad de `claude-dev`. Para la 7b y la 7c conviene pasar `--base-branch claude-dev`, o hacer antes un commit WIP en `claude-dev`, para que el worker vea el código de la 7a.
- ~~**La lista de endpoints de `software_analisis.md` (sección 5)** tiene los números de línea de una salida de `grep` vieja. Se podría regenerar o quitar los números.~~ (hecho 2026-12-03: se quitaron los números de línea y se indica el comando `grep` para ubicarlos.)
- ~~**Filtro "Atención":** hoy no incluye las propiedades con atraso. Se podría sumar `meses_atraso > 0` al filtro y a las métricas del encabezado.~~ (hecho 2026-12-03, Tarea 9b: `utils/atencion.js`.)

## Detectados en la revisión de la Tarea 8 (2026-11-30)

- ~~**`guardar_archivo` (portadas y contratos) sigue usando la extensión y el nombre del cliente:** la 8a limpió solo la subida de planillas. Es el mismo pendiente de "Validación de rutas" de la sección de seguridad; `nombre_seguro_archivo` ya existe y se puede reutilizar.~~ (descartado 2026-12-03: app de uso personal, no se consideran usos maliciosos.)
- ~~**Worktrees de Orca abiertos:** los worktrees `tarea8a-backend` y `tarea8b-frontend` siguen abiertos (Orca los deja así por defecto). Se pueden cerrar desde Orca cuando no se necesiten.~~ (2026-12-03: ya no hay worktrees abiertos.)

## Detectados en la revisión de la Tarea 9 (2026-12-03)

- **Tests de componentes React (decisión del usuario):** sigue abierto el pendiente de la Tarea 3. Requiere agregar Vitest y Testing Library como dependencias de desarrollo, así que no se hizo en modo ausente.
- **Aviso de npm sobre `esbuild`:** `npm install` muestra "1 package has install scripts not yet covered by allowScripts: esbuild (postinstall)". La versión de npm instalada no ejecuta scripts de instalación sin aprobación. El build funciona igual, porque esbuild trae su binario como paquete opcional. Si algún día falla, revisa con `npm install-scripts ls`.
- **`start-app.bat` con la entrada redirigida:** `timeout /t 2` falla ("No es compatible la redirección de entradas") si el lanzador se ejecuta desde otro programa con stdin redirigido, como un agente. Con doble clic o el acceso directo no pasa. Se podría cambiar por `ping -n 3 127.0.0.1 >nul`.
- **OmniRoute escucha en `0.0.0.0` sin API key:** está fuera del proyecto. El proxy de modelos de OpenCode lo avisa al arrancar. Para limitarlo a este PC, agrega `OMNIROUTE_SERVER_HOST=127.0.0.1` en `C:\Users\<usuario>\.omniroute\.env`.
- **Carpetas con el historial viejo:** `C:\dev\gestor-arriendos-viejo` y `C:\dev\gestor-arriendos-respaldo.git` todavía contienen los datos personales purgados. Bórralas cuando confirmes que todo funciona (es irreversible, por eso no se hizo en modo ausente). Lo mismo para la rama local `MaikAF/read-claude-md-instructions`, que no se subió al repositorio nuevo.

## Detectados en la revisión de la Tarea 10 (2026-12-04)

- **Ícono de la pestaña:** `frontend/index.html` referencia `/vite.svg`, que no existe (404 en `gestor.log`). La pestaña queda sin ícono. Se podría copiar `multimedia/icon.png` a `frontend/public/` y apuntar el `<link rel="icon">` a él.
- **Suspensión del PC:** si el equipo se suspende con la app abierta, al volver el servidor puede haberse apagado por falta de latidos, y la pestaña muestra "No se pudo conectar…". Basta con abrir la app de nuevo desde el acceso directo. Si molesta, se puede subir `ESPERA_SIN_LATIDO` en `backend/arranque.py`.
- **`test_selector_carpeta.py`:** la 10a le quitó los docstrings. No afecta a los tests.
- **Sin firma digital:** el cliente verá SmartScreen la primera vez (decisión del usuario: sin costo).
- **Worktrees de Orca abiertos:** `tarea9a-scripts`, `tarea9b-frontend` y `tarea10a`–`tarea10d` siguen abiertos. Se pueden cerrar desde Orca.

## Antes de hacer público el repositorio (2026-12-04)

- **Correo en los commits:** los commits hechos desde este PC tienen como autor `MaikAF <correo personal de Gmail>`. Al hacer público el repositorio, ese correo queda visible en el historial. Si no quieres que se vea, configura `git config user.email <id>+MaikAF@users.noreply.github.com` para los próximos commits. Para ocultarlo en los anteriores habría que reescribir el historial otra vez, y eso es irreversible.
- ~~**Nombre real en la documentación interna:** `docs/historial/*.md` (rutas `C:\Users\<nombre>\...`) y `docs/pendientes.md` (nombre de una planilla) contienen tu nombre. Además, `docs/claude.md`, `docs/informe_ausente.md`, `docs/opencode_instructions.md` y `docs/historial/` son documentos del proceso de desarrollo con agentes. Decide si se publican tal cual, se limpian o se sacan del repositorio.~~ (hecho 2026-12-04: en los archivos actuales el nombre se reemplazó por `<usuario>`/`<nombre>` y los documentos de proceso se conservan. El historial de git anterior todavía contiene esas líneas, igual que el nombre de autor de los commits.)
- ~~**Licencias de terceros dentro del instalador:** las licencias MIT y BSD de las dependencias piden incluir su aviso al distribuir binarios. Hoy el `Setup.exe` no incluye esos textos. Sugerencia: generar un `THIRD_PARTY_LICENSES.txt` (por ejemplo con `pip-licenses` y `npx license-checker`), agregarlo en `[Files]` del `.iss` y en el repositorio.~~ (hecho 2026-12-04: `packaging/licencias_terceros.py`, sin dependencias, genera `THIRD_PARTY_LICENSES.txt` en cada `build.bat`; el instalador copia ese archivo y `LICENSE.txt` a la carpeta del programa.)
- **Publicar el instalador:** el README indica descargar `GestorInmobiliario-Setup-1.0.0.exe` desde *Releases*. Hay que crear el Release `v1.0.0` en GitHub y subir el `.exe` como *asset* (no se versiona en git).
