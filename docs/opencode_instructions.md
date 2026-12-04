# Ficha OpenCode — Tarea 9: Pendientes de arranque, interfaz y diálogo

> Fichas anteriores en `docs/historial/` (la anterior es `tarea8_errores_manuales.md`). Origen: `docs/pendientes.md`, secciones de las Tareas 2, 3, 4 y 7a. Se hace en **modo ausente**.
>
> Se divide en **dos entregas que no comparten archivos**. Cada una la hace un worker en su propio worktree, creado desde `claude-dev`:
> - **9a: scripts de instalación y arranque, y el diálogo "Examinar"**.
> - **9b: frontend** (filtro "Atención" con atraso y estilo de `DateInput` al editar).
>
> Claude hace el resto: sacar `Gestor Inmobiliario.lnk` de git y agregarlo al `.gitignore`, y actualizar la documentación.

## Contexto mínimo
- La app es de uso personal y corre solo en este PC (`127.0.0.1`). Backend FastAPI en `backend/` (Python 3.12, venv en `backend\venv`). Frontend React + Vite en `frontend/` (puerto 3000).
- Python: `py -3.12` tiene las dependencias. `python` a secas es el alias de la Microsoft Store, y `py` sin versión usa 3.13, que no las tiene.
- Scripts de la raíz: `start-app.bat` (lo usa el acceso directo) llama a `start-backend.bat` y `start-frontend.bat` si los puertos están libres. `start-all.bat` los abre en ventanas visibles. `create-shortcut.ps1` crea el acceso directo `Gestor Inmobiliario.lnk` en el Escritorio y en la raíz.
- Frontend: `App.jsx` calcula `propertiesRequiringAttention`, que alimenta la pestaña "⚠️ Requieren Atención" de `Header.jsx`, la tarjeta de métricas "N Requieren Acción" y la lista filtrada. Cada propiedad trae del backend `alerta` (`color`, `motivo`, `urgente`), `meses_atraso` (entero o `null`; positivo = meses de atraso, negativo = adelantado) y `estado_pago` (`codigo`, `mensaje`).
- Las funciones puras del frontend están en `frontend/src/utils/` y se prueban con `node --test src/utils/` (archivos `*.test.mjs`).

---

## 9a — Scripts de arranque y diálogo "Examinar"

### Diseño
1. **`install.bat`** (nuevo, en la raíz). Instala todo desde cero. Se ejecuta con doble clic, así que debe terminar con `pause`.
   - `cd /d "%~dp0"`.
   - Comprueba Python con `py -3.12 --version >nul 2>&1`. Si falla, muestra `No se encontró Python 3.12. Instálalo desde https://www.python.org/downloads/ y vuelve a ejecutar install.bat.`, hace `pause` y `exit /b 1`.
   - Si **no** existe `backend\venv\Scripts\python.exe`, crea el venv con `py -3.12 -m venv backend\venv`. Si ya existe, lo reutiliza y lo dice (`Entorno virtual existente: se reutiliza.`).
   - Instala el backend con `backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt`.
   - Comprueba npm con `where npm >nul 2>&1`. Si falla, muestra `No se encontró Node.js (npm). Instálalo desde https://nodejs.org/ y vuelve a ejecutar install.bat.`, hace `pause` y `exit /b 1`.
   - Instala el frontend: `pushd frontend`, `call npm install` (**con `call`**: `npm` es un `.cmd`, y sin `call` el script termina ahí) y `popd`.
   - Después de cada paso, `if errorlevel 1` → muestra `Error en el paso: <paso>.`, `pause` y `exit /b 1`.
   - Al final: `Instalación completa. Inicia la aplicación con start-app.bat o con el acceso directo.` y `pause`.
   - No crea `frontend\.env`: el frontend usa `http://localhost:8000` por defecto.
2. **`start-backend.bat`** (uso diario):
   - Antes de `call venv\Scripts\activate.bat`: si no existe `venv\Scripts\activate.bat` → `echo No se encontró el entorno virtual (backend\venv). Ejecuta install.bat desde la carpeta del proyecto.`, `pause` y `exit /b 1`.
   - **Quita `--reload`** del comando de uvicorn. Todo lo demás queda igual (`--host 127.0.0.1 --port 8000`).
3. **`start-backend-dev.bat`** (nuevo): copia de `start-backend.bat`, ya con la comprobación del venv, pero **con** `--reload` y con el título `Backend (desarrollo) - Gestor Inmobiliario`.
4. **`start-frontend.bat`**: antes de `npm run dev`, si no existe `node_modules` (ya está en `frontend/` por el `cd`) → `echo No se encontraron las dependencias del frontend (frontend\node_modules). Ejecuta install.bat desde la carpeta del proyecto.`, `pause` y `exit /b 1`.
5. **`create-shortcut.ps1`**: reemplaza la ruta escrita a mano por la carpeta del script.
   ```powershell
   $ProjectDir = $PSScriptRoot
   if (-not $ProjectDir) { $ProjectDir = (Get-Location).Path }
   ```
   No cambies nada más del script.
6. **`backend/selector_carpeta.py`**: en `seleccionar_carpeta`, justo después de `root.attributes('-topmost', True)` y antes del `try`, agrega:
   ```python
   # Traer la ventana al frente: Windows puede negarle el foco a un proceso en segundo plano
   root.update_idletasks()
   root.lift()
   root.focus_force()
   ```
   No cambies nada más del archivo.

### Archivos permitidos (9a)
`install.bat` (nuevo), `start-backend.bat`, `start-backend-dev.bat` (nuevo), `start-frontend.bat`, `create-shortcut.ps1`, `backend/selector_carpeta.py`. Además, el informe `Reporte_9a.md` en la raíz del worktree.

### Fuera de alcance (9a)
`start-app.bat`, `start-all.bat`, `backend/main.py`, el frontend, `.gitignore`, `Gestor Inmobiliario.lnk` y la documentación.

### Criterios de aceptación (9a)
**(a) Los verifica OpenCode:**
- `py -3.12 -m unittest discover` desde `backend/` pasa todos los tests (hoy son 109).
- `py -3.12 -m py_compile backend/selector_carpeta.py` no da errores.
- Grep: `--reload` aparece en `start-backend-dev.bat` y **no** en `start-backend.bat`; `C:\dev` ya no aparece en `create-shortcut.ps1`; `call npm install` aparece en `install.bat`.
- Smoke test en tu worktree (que **no** tiene `backend\venv` ni `frontend\node_modules`). Ejecuta desde la raíz del worktree en `cmd`:
  - `echo.| cmd /c start-backend.bat` → muestra el mensaje del venv y termina con código 1 (`echo %errorlevel%`).
  - `echo.| cmd /c start-frontend.bat` → muestra el mensaje de `node_modules` y termina con código 1.
- **No ejecutes** `install.bat`, `create-shortcut.ps1` ni `start-backend-dev.bat`: instalan paquetes, crean accesos directos o dejan un servidor corriendo.

**(b) Los verifican Claude o el usuario:**
- `install.bat` sobre la instalación existente termina con "Instalación completa." y la app arranca con `start-app.bat`.
- `create-shortcut.ps1` crea el acceso directo con la ruta del proyecto y abre la app.
- "Examinar" abre el diálogo delante del navegador.

---

## 9b — Frontend: filtro "Atención" con atraso y estilo de `DateInput`

### Diseño
1. **`frontend/src/utils/atencion.js`** (nuevo):
   ```js
   export function requiereAtencion(propiedad)
   ```
   Devuelve `true` si se cumple cualquiera de estas condiciones:
   - `propiedad.alerta.color`, en minúsculas, es `rojo`, `amarillo` o `naranja`;
   - `propiedad.alerta.urgente` es verdadero;
   - `propiedad.meses_atraso` es un número **mayor que 0**.

   En cualquier otro caso devuelve `false`, incluso si `propiedad` es `null` o `undefined`, si no trae `alerta`, o si `meses_atraso` es `null`, 0 o negativo. Usa *optional chaining*; no debe lanzar errores.
2. **`frontend/src/utils/atencion.test.mjs`** (nuevo, con `node:test` y `node:assert`, igual que `validaciones.test.mjs`). Casos mínimos:
   - color `rojo`, `Amarillo` (con mayúscula) y `naranja` → `true`; color `verde` → `false`;
   - `urgente: true` con color `verde` → `true`;
   - color `verde` con `meses_atraso` en 1 y en 3 → `true`;
   - color `verde` con `meses_atraso` en 0, en -2 y en `null` → `false`;
   - sin `alerta` y con `meses_atraso: 2` → `true`;
   - `requiereAtencion(null)`, `requiereAtencion(undefined)` y `requiereAtencion({})` → `false`.
3. **`frontend/src/App.jsx`** (cambios puntuales):
   - `propertiesRequiringAttention` pasa a ser `propiedades.filter(requiereAtencion)`, con el import desde `./utils/atencion`. Actualiza el comentario: `// Propiedades que requieren atención (alerta roja, amarilla, naranja o urgente, o con meses de atraso)`.
   - En la búsqueda de `filteredProperties`, agrega `p.estado_pago?.mensaje?.toLowerCase().includes(term)` a las condiciones, así "atraso" encuentra las propiedades atrasadas.
   - No toques nada más: el contador de `Header` y la tarjeta "Requieren Acción" ya usan `propertiesRequiringAttention.length`.
4. **`frontend/src/components/DateInput.jsx`**: agrega el prop `variant`, con valor por defecto `'new'`.
   - Con `'new'`, el `className` del input de texto queda **idéntico** al actual.
   - Con `'edit'`, usa el estilo de los demás campos de `EditPropertyModal`: `w-full pl-4 pr-11 py-3 rounded-2xl border focus:ring-4 transition-all text-sm font-semibold text-slate-900 outline-none`, más `border-slate-200 focus:border-blue-500 focus:ring-blue-50` si es válido. Si es inválido, usa el mismo rojo que ahora: `border-red-500 focus:border-red-600 focus:ring-red-100`.
   - Arma las clases con una constante o un objeto por variante, **sin** plantillas `${}` anidadas dentro de otra plantilla (ver las notas de entorno).
   - Documenta el prop en el comentario JSDoc del componente.
5. **`frontend/src/components/EditPropertyModal.jsx`**: agrega `variant="edit"` a los 3 `<DateInput`. No cambies nada más.

### Archivos permitidos (9b)
`frontend/src/utils/atencion.js` (nuevo), `frontend/src/utils/atencion.test.mjs` (nuevo), `frontend/src/App.jsx`, `frontend/src/components/DateInput.jsx`, `frontend/src/components/EditPropertyModal.jsx`. Además, el informe `Reporte_9b.md` en la raíz del worktree.

### Fuera de alcance (9b)
`Header.jsx`, `PropertyCard.jsx`, `NewPropertyModal.jsx`, `services/api.js`, el backend, `package.json` (**no agregues dependencias**) y la documentación.

### Criterios de aceptación (9b)
**(a) Los verifica OpenCode.** Desde `frontend/`. Tu worktree no tiene `node_modules`: ejecuta `npm ci` una vez, que respeta `package-lock.json` y no lo modifica.
- `node --test src/utils/` → 0 fallos, incluidos los tests nuevos de `atencion`.
- `npm run build` termina sin errores.
- `git diff --stat` muestra solo los archivos permitidos, y `package.json` y `package-lock.json` no cambian.
- Grep: `requiereAtencion` aparece en `App.jsx` (import y uso); `variant="edit"` aparece 3 veces en `EditPropertyModal.jsx`.

**(b) Los verifican Claude o el usuario:**
- Una propiedad con alerta verde y atraso mayor que 0 aparece en "Requieren Atención" y suma en el contador y en la tarjeta de métricas.
- Buscar "atraso" encuentra las propiedades atrasadas.
- Al editar, los 3 campos de fecha se ven del mismo tamaño y estilo que los demás campos. En "Nueva propiedad" no cambian.

---

## Instrucciones para OpenCode
- Haz **solo la entrega que te asignaron** (9a o 9b). Trabaja en tu worktree; no toques `C:\dev\gestor-arriendos` directamente.
- Antes de empezar, ejecuta `git log -1 --oneline` y anota la base en tu Reporte. Debe ser `3ec6dc8` (rama `claude-dev`).
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes `uvicorn`**, `npm run dev`, `start-app.bat`, `start-all.bat` ni `start-backend-dev.bat`, y no importes `backend/main.py`.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff`, `git log` y `git show HEAD:<ruta>`.
- No toques `backend/arriendos.db`, `backend/uploads/` ni `frontend/.env`.
- Edita con cambios puntuales: no reescribas archivos completos, salvo los nuevos.
- Copia los mensajes textualmente desde esta ficha, con tildes. En los `.bat`, escríbelos sin tildes ni eñes (la consola de `cmd` los muestra mal): por ejemplo, `No se encontro` e `Instalacion completa`.
- Escribe `Reporte_9a.md` o `Reporte_9b.md` en la raíz de tu worktree con evidencia: base, archivos tocados, y la salida real de cada comando de los criterios (a). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` **con el dispatchId** y un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)
### 9a
El worker `ctx_234f60b5299a` trabajó en el worktree `tarea9a-scripts` sobre `3ec6dc8`. Su primer intento falló con `ECONNREFUSED` porque OmniRoute estaba detenido; lo retomó y terminó con `worker_done`. Dejó el informe en `Reporte_9a.md`, dentro de su worktree:
- tocó los 6 archivos permitidos;
- `unittest discover` corrió 109 tests, OK;
- `py_compile` no dio errores;
- los greps de `--reload`, `C:\dev` y `call npm install` dieron lo esperado.

**No ejecutó los smoke tests** de los `.bat` ("requieren ejecución manual en cmd").

### 9b
El worker `ctx_468fda57d30a` trabajó en el worktree `tarea9b-frontend` sobre `3ec6dc8`. Su primer intento falló con `ECONNREFUSED` porque OmniRoute estaba detenido; lo retomó y terminó con `worker_done`. Dejó el informe en `Reporte_9b.md`, dentro de su worktree:
- tocó los 5 archivos permitidos;
- `npm ci` funcionó;
- `node --test src/utils/` corrió 84 tests, con 0 fallos;
- `npm run build` terminó bien;
- `package.json` y `package-lock.json` no cambiaron.

## Revisión (Claude)
### 9b — 2026-12-03
- **Veredicto: aprobada.** Revisé `git status`, `git diff --stat` y el diff, en ese orden, y recién después el reporte. Son 3 archivos modificados (+24/−11) más 2 nuevos, todos permitidos, sobre la base correcta. El diff coincide con el reporte.
- **Diseño:** la clase de `variant='new'` es idéntica a la anterior y no hay plantillas `${}` anidadas. `requiereAtencion` exige `urgente === true`; antes bastaba con un valor verdadero, pero el backend envía un booleano, así que el comportamiento no cambia.
- **Seguridad:** no aparecen dependencias nuevas, secretos ni cambios de red.
- **Correcciones:** ninguna. Apliqué el diff a `claude-dev` con `git apply` y copié los 2 archivos nuevos.

### 9a — 2026-12-03
- **Veredicto: aprobada con correcciones.** Revisé `git status`, `git diff --stat` y el diff, en ese orden. Son 6 archivos, todos permitidos, sobre la base correcta. `create-shortcut.ps1` y `selector_carpeta.py` están bien y los apliqué tal cual. **Los 4 `.bat` tenían errores**, y el reporte no los detectó porque no se ejecutaron los smoke tests:
  1. `echo ... (backend\venv).` y `echo ... (npm).` estaban dentro de bloques `if (...)`. El `)` del mensaje cierra el bloque antes de tiempo. Afectaba a `start-frontend.bat`, `start-backend-dev.bat` e `install.bat`.
  2. `start-frontend.bat` mostraba el mensaje del venv en lugar del de `node_modules`.
  3. En `start-backend.bat`, al cerrar uvicorn, la ejecución seguía hasta la etiqueta `:printmsg` y mostraba el error del venv.
  4. Mensajes partidos en varias líneas, con espacios al final; `start-backend-dev.bat` imprimía "se reutiliza"; dos archivos quedaron sin salto de línea final.
- **Corrección de Claude:** reescribí los 4 `.bat` con saltos de línea CRLF y `goto` a etiquetas, en vez de mensajes dentro de bloques con paréntesis. Mantienen el diseño de la ficha.
- **Seguridad:** no aparecen secretos ni `shell=True`. `install.bat` solo instala lo que ya está en `requirements.txt` y `package-lock.json`.

### Verificación integrada (b), ejecutada una vez por Claude
| Prueba | Resultado |
|---|---|
| `start-backend.bat`, `start-backend-dev.bat` y `start-frontend.bat` en una carpeta sin venv ni `node_modules` | Muestran su mensaje y terminan con código 1 |
| `install.bat` sobre la instalación real | "Entorno virtual existente: se reutiliza.", dependencias ya instaladas, `npm install` OK, código 0. `package.json` y `package-lock.json` sin cambios |
| `unittest discover` (backend) | `Ran 109 tests … OK` |
| `node --test src/utils/` y `npm run build` (frontend) | `pass 84`, `fail 0`; build OK |
| `start-app.bat` | Levanta los puertos 8000 y 3000; uvicorn corre **sin** `--reload`; `localhost:3000` responde 200. Servidores detenidos después |
| `requiereAtencion` sobre los datos reales de la API | 3 de 5 propiedades, igual que el criterio anterior. Ninguna tiene atraso hoy, así que el caso nuevo solo lo cubren los tests unitarios |
| `create-shortcut.ps1` | Acceso directo del Escritorio → `C:\dev\gestor-arriendos\start-app.bat`, con ícono; el `.lnk` de la raíz queda ignorado por git |

**No probado por Claude:** que el diálogo "Examinar" quede delante del navegador (es una ventana del escritorio), y la vista del filtro y de los campos de fecha en el navegador. Quedan para la prueba manual del usuario.

### Prueba manual (usuario) — pendiente
1. **Examinar:** en "Nueva propiedad", pulsa "📂 Examinar…". El diálogo aparece **delante** del navegador.
2. **Atención con atraso:** edita una propiedad con alerta verde y pon 1 mes de atraso. Aparece en "⚠️ Requieren Atención", y el contador y la tarjeta "Requieren Acción" suben en 1. Buscar "atraso" la encuentra. Deshaz el cambio después.
3. **Fechas al editar:** en "Editar propiedad", los 3 campos de fecha tienen el mismo alto, borde y letra que los demás campos. En "Nueva propiedad" se ven como antes.
4. **Arranque:** abre la app con el acceso directo del Escritorio, que se regeneró.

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
