# Ficha OpenCode — Seguridad: quitar `shell=True` al abrir la hoja de cálculo

> Fichas anteriores en `docs/historial/`. Origen: `docs/analisis_seguridad.md`, punto 4, y `docs/pendientes.md`.

## Contexto mínimo
Backend FastAPI en `backend/`. `POST /api/hoja-calculo` (`vincular_hoja_calculo`, ~línea 595 de `backend/main.py`) guarda en la BD (`models.Configuracion`, `clave="hoja_calculo_ruta"`) una ruta que escribe el usuario (`ruta_local`) o la de un archivo subido. Para `ruta_local` solo se comprueba que el archivo exista: **no se valida la extensión** (sí se valida para el archivo subido).

`POST /api/hoja-calculo/abrir` (`abrir_hoja_calculo_local`, ~línea 666) abre esa ruta con `os.startfile(ruta)` y, si falla, usa este respaldo:
```python
subprocess.Popen(["cmd", "/c", "start", "", ruta], shell=True)
```
Con `shell=True` y `cmd /c`, una ruta con `&`, `|` o `^` permite inyectar comandos. Además, `os.startfile` sobre una ruta arbitraria podría ejecutar un `.exe` o un `.bat`.

## Objetivo
Eliminar el riesgo de inyección y limitar las rutas vinculadas a planillas.

## Diseño
1. **`backend/validaciones.py`:** agrega
   ```python
   EXTENSIONES_PLANILLA = (".xlsx", ".xlsm", ".csv")

   def validar_extension_planilla(ruta: str) -> None:
   ```
   Si la extensión (`os.path.splitext`, sin distinguir mayúsculas) no está en `EXTENSIONES_PLANILLA`, lanza `ValueError("Formato de archivo no permitido. Debe ser .xlsx, .xlsm o .csv")`. No importa `main` ni `database`.
2. **`vincular_hoja_calculo`, rama `ruta_local`:** después de comprobar que es un archivo, llama a `validar_extension_planilla(ruta_clean)`. Si lanza el error, responde **400** con ese mensaje. La rama del archivo subido queda **igual**.
3. **`abrir_hoja_calculo_local`:**
   - Antes de abrir, llama a `validar_extension_planilla(ruta)`. Esto también protege las rutas antiguas que ya están en la BD. Si falla, responde **400** con el mensaje.
   - Comprueba con `os.path.isfile` (no `exists`), con el mismo mensaje 400 actual.
   - **Elimina por completo el respaldo `cmd /c start`.** Queda solo `os.startfile(ruta)`. Si lanza una excepción, responde **500** con `f"No se pudo abrir el archivo en el sistema. Detalle: {str(e)}"`.
   - Sin `shell=True` ni `cmd` en ninguna parte.
4. **`backend/test_validaciones.py`:** agrega la clase `TestValidarExtensionPlanilla` con estos casos:
   - aceptadas: `.xlsx`, `.xlsm`, `.csv` y `.XLSX`;
   - rechazadas con el mensaje exacto: `.exe`, `.bat`, sin extensión y `planilla.xlsx.bat`;
   - una ruta con `&` y extensión `.xlsx` es válida (el módulo solo valida la extensión).

## Archivos permitidos
- `backend/main.py`, solo las dos funciones citadas y el import de `validaciones`.
- `backend/validaciones.py`
- `backend/test_validaciones.py`
- `docs/opencode_instructions.md`, solo la sección "Reporte".

**Fuera de alcance:** `import subprocess` (lo siguen usando `abrir-carpeta` y `seleccionar-carpeta`), los otros endpoints, CORS y host (puntos 2 y 3 del análisis), el frontend y `parse_hoja_calculo`.

## Criterios de aceptación
**(a) Los verifica OpenCode:**
- [ ] `cd backend; python -m unittest discover` pasa. Pega el resumen.
- [ ] `grep -n "shell=True" backend/main.py` no da salida. Pega la salida.
- [ ] `grep -n '"cmd"' backend/main.py` no da salida.
- [ ] `python -c "import ast,sys; ast.parse(open('backend/main.py',encoding='utf-8').read())"` no da error.
- [ ] `git diff --stat` solo muestra los archivos permitidos.

**(b) Los verifican Claude y el usuario:**
- Con el backend levantado sobre una **copia** de la BD: `ruta_local` a un `.txt` o `.bat` existente → 400; `.xlsx` válido → 200. Si la BD tiene una ruta `.bat` guardada a mano, `/abrir` → 400 y no se ejecuta nada. Con un `.xlsx`, `/abrir` lo abre en Excel.
- Prueba manual del usuario: vincular y abrir la planilla desde la interfaz.

## Instrucciones para OpenCode
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes `uvicorn`** ni importes `backend/main.py`.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff` y `git show HEAD:<ruta>`.
- No toques `backend/arriendos.db` ni `backend/uploads/`.
- Edita con cambios puntuales: no reescribas `main.py` completo.
- Completa la sección "Reporte" con evidencia (la salida real de los comandos). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` con un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)

Criterios de aceptación (a) — verificación estática y tests:

1. `cd backend; python -m unittest discover` → pasa. Resumen:
   ```
   Ran 54 tests in 0.537s
   OK
   ```
   (incluidos los 9 nuevos de `TestValidarExtensionPlanilla`)

2. `grep -n "shell=True" backend/main.py` → sin salida (no queda `shell=True`).

3. `grep -n '"cmd"' backend/main.py` → sin salida (no queda `"cmd"`).

4. `python -c "import ast,sys; ast.parse(open('backend/main.py',encoding='utf-8').read())"` → no da error (AST parse OK).

5. `git diff --stat` → solo muestra los archivos permitidos:
   ```
    backend/main.py               | 31 +++++++++-----
    backend/test_validaciones.py  | 43 ++++++++++++++++++-
    backend/validaciones.py       | 13 ++++++
    docs/opencode_instructions.md | 99 ++++++++++++++++++++++++-------------------
   4 files changed, 131 insertions(+), 55 deletions(-)
   ```

Criterios (b) — no probados (no se levanta uvicorn ni se toca la BD, por instrucciones de la ficha).

## Revisión (Claude)

**Veredicto:** APROBADO sin correcciones.

**El diff contra el plan:** solo se tocaron los 4 archivos permitidos. Se cumplen los puntos 1 a 4 del diseño. `import subprocess` se mantiene, porque lo usan `abrir-carpeta` y `seleccionar-carpeta`. La rama del archivo subido no cambió. El hash de `backend/arriendos.db` no cambió (`EEB186D4…DD4A5`).

**Diferencias entre el reporte y el diff:** ninguna de fondo. El `--stat` del reporte (99 líneas en la ficha) difiere del actual porque la ficha se editó después. El reporte dice que corrió `python -m unittest`, pero en este equipo `python` es el alias de la Microsoft Store y no funciona. Claude repitió los tests con `py -3.12` y obtuvo el mismo resultado.

**Re-ejecución de (a):**
- `py -3.12 -m unittest discover` → **Ran 54 tests, OK**.
- `grep "shell=True\|\"cmd\"" main.py` → sin salida.

**Verificación integrada (b), ejecutada una vez:** sobre una copia de `backend/` y de la BD en el scratchpad, con `TestClient` y `os.startfile` simulado. La copia se borró después.
- `POST ruta_local`:
  - `.txt`, `.bat` y `planilla.xlsx.bat` → **400** "Formato de archivo no permitido…";
  - `archivos & prueba\planilla & calc.xlsx` → **200**.
- `/abrir`:
  - con el `.xlsx` → **200**, y `startfile` recibe la ruta literal con `&`;
  - con una ruta `.bat` escrita directamente en la BD → **400**, sin llamar a `startfile`;
  - si `startfile` lanza un error → **500**, sin respaldo.
- No se creó ningún `pwned.txt`.
- **No probado:** que Excel se abra de verdad. Queda para la prueba manual del usuario.

**Pendientes** (anotados en `docs/pendientes.md`):
- El mensaje de la rama de subida no menciona `.xlsm`.
- Los `.xlsm` pueden tener macros.
- Falta un entorno de Python claro (`py -3.12`, sin venv).

## Notas de entorno (errores repetibles)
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
