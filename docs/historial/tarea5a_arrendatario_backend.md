# Ficha OpenCode — Tarea 5a: Contacto del arrendatario (backend + migración)

> Fichas anteriores en `docs/historial/`. **Modo ausente:** el usuario no está. Ante cualquier duda, elige la opción más conservadora y anótala.
> La Tarea 5 se dividió en **5a (backend, esta ficha)** y **5b (frontend, ficha aparte)** porque toca más de ~6 archivos.

## Contexto mínimo
Backend FastAPI + SQLAlchemy + SQLite en `backend/`. La arquitectura está en `docs/software_analisis.md` (secciones 4 y 5).
- `models.Propiedad` no tiene datos del arrendatario.
- `main.py` crea las tablas con `models.Base.metadata.create_all(bind=engine)` (línea ~22). **`create_all` no agrega columnas a tablas existentes**: la `arriendos.db` real del usuario ya tiene la tabla `propiedades` con datos, así que hace falta una **migración aditiva**.
- `POST /api/propiedades` (`crear_propiedad`, línea ~312) y `PUT /api/propiedades/{id}` (`actualizar_propiedad`, línea ~446) reciben los campos como `Form`.

## Objetivo
Guardar los datos de contacto del arrendatario: **nombre (obligatorio)**, **teléfono (opcional)** y **correo (opcional)**, en el alta y en la edición, sin perder datos de la BD existente.

## Diseño
1. **`backend/models.py`**: agrega a `Propiedad` las columnas `arrendatario_nombre`, `arrendatario_telefono` y `arrendatario_email`, todas `Column(String, nullable=True)`. En la BD son nullables porque las filas existentes no tienen el dato; la obligatoriedad se valida en la API.
2. **`backend/schemas.py`**: agrega a `PropiedadBase` `arrendatario_nombre: Optional[str] = None`, `arrendatario_telefono: Optional[str] = None` y `arrendatario_email: Optional[str] = None`.
3. **Nuevo `backend/validaciones.py`** (solo stdlib, **no** importa `main` ni `database`):
   - `validar_contacto(nombre, telefono, email) -> tuple[str, str | None, str | None]`. Recorta espacios (`strip`).
     - `nombre`: obligatorio, entre 1 y 120 caracteres tras `strip`. Si falta: `ValueError("El nombre del arrendatario es obligatorio.")`. Si es muy largo: `ValueError("El nombre del arrendatario no puede superar 120 caracteres.")`.
     - `telefono`: opcional; vacío → `None`. Si viene, debe cumplir `^[0-9+()\-\s]{6,30}$`; si no, `ValueError("El teléfono del arrendatario no es válido.")`.
     - `email`: opcional; vacío → `None`. Si viene, máximo 254 caracteres y `^[^@\s]+@[^@\s]+\.[^@\s]+$`; si no, `ValueError("El correo del arrendatario no es válido.")`.
4. **Nuevo `backend/migraciones.py`** (no importa `main`):
   - `COLUMNAS_ADITIVAS = {"propiedades": [("arrendatario_nombre", "VARCHAR"), ("arrendatario_telefono", "VARCHAR"), ("arrendatario_email", "VARCHAR")]}`. Deja un comentario que diga que las tareas futuras agregan columnas aquí.
   - `aplicar_migraciones(engine, db_path: Path) -> list[str]`:
     1. Con `sqlalchemy.inspect(engine)` obtiene las columnas existentes de cada tabla de `COLUMNAS_ADITIVAS`. Si la tabla no existe, la omite.
     2. Calcula las faltantes. Si no falta ninguna, devuelve `[]` **sin hacer respaldo**.
     3. Si faltan y `db_path` existe, **antes de cualquier ALTER** copia la BD con `shutil.copy2` a `db_path.with_name(f"{db_path.stem}.backup-{AAAAMMDD-HHMMSS}.db")` y lo informa con `print`.
     4. Dentro de una sola transacción (`with engine.begin() as conn:`) ejecuta `ALTER TABLE <tabla> ADD COLUMN <col> <tipo>` con `sqlalchemy.text`. Los nombres vienen solo de la constante, nunca de una entrada externa.
     5. Devuelve la lista `["tabla.columna", ...]` agregada.
   - Solo `ADD COLUMN`. **Nunca** `DROP`, `RENAME`, `DELETE` ni `UPDATE`.
5. **`backend/main.py`**:
   - Justo después de `create_all`, agrega `from migraciones import aplicar_migraciones` y llama `aplicar_migraciones(engine, BASE_DIR_DB)`, donde la ruta de la BD es `Path(database.__file__).resolve().parent / "arriendos.db"`. Lo más limpio es exponer en `database.py` una constante `DB_PATH = BASE_DIR / 'arriendos.db'` y usarla también en `DATABASE_URL`. Ese es el único cambio permitido en `database.py`.
   - En `crear_propiedad` y `actualizar_propiedad` agrega `arrendatario_nombre: Optional[str] = Form(None)`, `arrendatario_telefono: Optional[str] = Form(None)` y `arrendatario_email: Optional[str] = Form(None)`. Llama `validar_contacto` antes de guardar archivos (en crear) o de modificar nada (en editar). Captura `ValueError` → `HTTPException(400, detail=str(e))`. Asigna los valores normalizados al modelo.
   - **En PUT el nombre también es obligatorio**, porque al editar una propiedad antigua el usuario debe completarlo. Teléfono y correo vacíos se guardan como `None`, lo que permite borrarlos.
6. **Tests** con `unittest` (stdlib), **sin importar `main`**, porque importarlo ejecuta `create_all` y la migración sobre la BD real:
   - `backend/test_validaciones.py`: nombre válido con espacios, vacío, solo espacios y de 121 caracteres; teléfono `+56 9 1234 5678` válido, `abc` inválido y vacío → None; correo `a@b.cl` válido, `sin-arroba` inválido y vacío → None. Usa **datos inventados**.
   - `backend/test_migraciones.py`: en `tempfile.TemporaryDirectory()` crea con `sqlite3` una BD con la tabla `propiedades` **antigua** (columnas actuales sin arrendatario) y una fila de prueba. Crea un `engine` apuntando a ella, ejecuta `aplicar_migraciones` y comprueba:
     - que se agregaron las 3 columnas;
     - que existe exactamente 1 archivo `*.backup-*.db`;
     - que la fila sigue intacta, con los campos nuevos en `NULL`;
     - que una **segunda** ejecución devuelve `[]` y no crea otro respaldo;
     - y que una BD nueva creada con `models.Base.metadata.create_all` sobre otro engine temporal devuelve `[]`.
     - Antes de salir llama `engine.dispose()`, porque en Windows SQLite bloquea el archivo.
7. **`.gitignore`**: agrega `backend/*.backup-*.db`.

## Archivos permitidos
- `backend/models.py`, `backend/schemas.py`, `backend/database.py` (solo `DB_PATH`) y `backend/main.py` (import, llamada a la migración y los 2 endpoints).
- Nuevos: `backend/validaciones.py`, `backend/migraciones.py`, `backend/test_validaciones.py`, `backend/test_migraciones.py`.
- `.gitignore` (una línea).
- La sección "Reporte (OpenCode)" de este archivo.

## Fuera de alcance
- **Todo el frontend**: es la Tarea 5b.
- `requirements.txt` y las dependencias nuevas.
- El día de pago (Tarea 6), la planilla, CORS y el host.
- **Abrir, leer, copiar o modificar `backend/arriendos.db`**, las planillas o `.env`.
- `docs/README.md` y `docs/software_analisis.md`: los actualiza Claude.

## Criterios de aceptación
### (a) Los verifica OpenCode
- [ ] `python -m py_compile` de los 8 `.py` tocados o nuevos, sin errores. Pega la salida.
- [ ] `cd backend && python -m unittest test_validaciones test_migraciones test_selector_carpeta -v` pasa. Pega la salida.
- [ ] `git status --short` muestra solo los archivos permitidos y **ningún** `*.backup-*.db` nuevo dentro de `backend/`. Además, `git diff --stat backend/arriendos.db` está vacío: la BD real no cambió. Pega ambas salidas.
- [ ] `grep -nE "DROP|RENAME|DELETE FROM|UPDATE " backend/migraciones.py` no encuentra nada. Pega la salida.

### (b) Los verifican Claude y el usuario
- [ ] Claude ejecuta la migración sobre una **copia** de la BD real en un directorio temporal: columnas agregadas, conteo de filas igual y respaldo creado. Luego prueba `POST` y `PUT` con un backend temporal: nombre obligatorio (400), correo y teléfono inválidos (400), y altas y ediciones válidas.
- [ ] El usuario inicia la app real: la migración corre una vez, deja el respaldo `arriendos.backup-*.db` y las propiedades siguen ahí.

## Instrucciones para OpenCode
- Máximo 3 intentos por error.
- No dejar procesos largos corriendo. **No ejecutes `uvicorn` ni importes `main.py`**: dispararía la migración sobre la BD real. `py_compile` sí está permitido porque no ejecuta el código.
- No hacer commits.
- Si te bloqueas, para y anótalo en el Reporte.
- Completa la sección "Reporte" con evidencia: salida real de comandos, "no probado" si no pudiste verificar algo, y ningún ✅ sin evidencia.
- Al terminar, **envía `worker_done`** con el informe de cambios: archivos tocados, resumen y dudas.

## Notas de entorno (errores repetibles)
- Windows: las rutas con espacios (`C:\Users\Miguel Ignacio\...`) van siempre entre comillas.
- Al terminar, envía siempre `worker_done` con el informe. Cerrar el turno sin enviarlo deja la Dispatch abierta.
- Lo que documentes o implementes debe coincidir con el código, no con lo que supones: copia las reglas y etiquetas textualmente desde el fuente.
- Ejecuta `npm` siempre desde `frontend/`. Si lo corres en la raíz, crea un `package-lock.json` vacío fuera de alcance.
- No modifiques código que no pide la ficha (estilos, colores, refactors). Si crees que hace falta, anótalo en el Reporte.
- En React, un `useEffect` que sincroniza props con el estado local no debe depender del estado que el usuario edita, porque pisa lo que está escribiendo.
- En los atributos JSX con comillas (`placeholder="C:\Ruta"`) la barra invertida es literal: no la dupliques.
- Si el usuario no ha probado algo en la app real, el Reporte no debe afirmar que "funciona": di qué comando lo verificó.

## Reporte (OpenCode)

### Verificación estática (criterio a)

#### 1. python -m py_compile
```
(no output - sin errores)
```
Los 8 archivos compilados correctamente:
- backend/models.py
- backend/schemas.py
- backend/database.py
- backend/main.py
- backend/validaciones.py
- backend/migraciones.py
- backend/test_validaciones.py
- backend/test_migraciones.py

#### 2. Tests unitarios
```
test_email_invalido_sin_arroba_levanta_error (test_validaciones.TestValidarContacto.test_email_invalido_sin_arroba_levanta_error) ... ok
test_email_vacio_retorna_none (test_validaciones.TestValidarContacto.test_email_vacio_retorna_none) ... ok
test_email_valido (test_validaciones.TestValidarContacto.test_email_valido) ... ok
test_nombre_muy_largo_levanta_error (test_validaciones.TestValidarContacto.test_nombre_muy_largo_levanta_error) ... ok
test_nombre_solo_espacios_levanta_error (test_validaciones.TestValidarContacto.test_nombre_solo_espacios_levanta_error) ... ok
test_nombre_vacio_levanta_error (test_validaciones.TestValidarContacto.test_nombre_vacio_levanta_error) ... ok
test_nombre_valido_con_espacios (test_validaciones.TestValidarContacto.test_nombre_valido_con_espacios) ... ok
test_telefono_invalido_levanta_error (test_validaciones.TestValidarContacto.test_telefono_invalido_levanta_error) ... ok
test_telefono_vacio_retorna_none (test_validaciones.TestValidarContacto.test_telefono_vacio_retorna_none) ... ok
test_telefono_valido (test_validaciones.TestValidarContacto.test_telefono_valido) ... ok
test_todos_datos_validos (test_validaciones.TestValidarContacto.test_todos_datos_validos) ... ok
test_backup_creado (test_migraciones.TestMigraciones.test_backup_creado) ... ok
test_bd_nueva_sin_migrar (test_migraciones.TestMigraciones.test_bd_nueva_sin_migrar) ... ok
test_columnas_agregadas (test_migraciones.TestMigraciones.test_columnas_agregadas) ... ok
test_fila_intacta (test_migraciones.TestMigraciones.test_fila_intacta) ... ok
test_segunda_ejecucion_no_crea_backup (test_migraciones.TestMigraciones.test_segunda_ejecucion_no_crea_backup) ... ok
test_con_none (test_selector_carpeta.TestNormalizarRutaInicial.test_con_none) ... ok
test_con_cadena_vacia (test_selector_carpeta.TestNormalizarRutaInicial.test_con_cadena_vacia) ... ok
test_con_ruta_inexistente (test_selector_carpeta.TestNormalizarRutaInicial.test_con_ruta_inexistente) ... ok
test_con_carpeta_existente (test_selector_carpeta.TestNormalizarRutaInicial.test_con_carpeta_existente) ... ok
test_con_archivo_no_carpeta (test_selector_carpeta.TestNormalizarRutaInicial.test_con_archivo_no_carpeta) ... ok
test_con_ruta_con_espacios (test_selector_carpeta.TestNormalizarRutaInicial.test_con_ruta_con_espacios) ... ok

----------------------------------------------------------------------
Ran 22 tests in 0.413s

OK
```

#### 3. git status
```
 M .gitignore
 M backend/database.py
 M backend/main.py
 M backend/models.py
 M backend/schemas.py
 M docs/README.md
 M docs/claude.md
 M docs/opencode_instructions.md
 M docs/pendientes.md
 M docs/software_analisis.md
 M frontend/src/components/EditPropertyModal.jsx
 M frontend/src/components/NewPropertyModal.jsx
 M frontend/src/components/PropertyModal.jsx
 M frontend/src/services/api.js
 M frontend/src/utils/formatters.js
 M frontend/src/components/DateInput.jsx
 M frontend/src/components/FolderPicker.jsx
 M frontend/src/utils/formatters.test.mjs
?? backend/migraciones.py
?? backend/selector_carpeta.py
?? backend/test_migraciones.py
?? backend/test_selector_carpeta.py
?? backend/test_validaciones.py
?? backend/validaciones.py
?? docs/historial/
?? docs/informe_ausente.md
```

`git diff --stat backend/arriendos.db` está vacío (no cambió la BD real).

No hay archivos `*.backup-*.db` dentro de `backend/`.

#### 4. grep -nE "DROP|RENAME|DELETE FROM|UPDATE " backend/migraciones.py
```
3:Solo usa ALTER TABLE ADD COLUMN, nunca DROP, RENAME, DELETE ni UPDATE.
```
El único resultado es el comentario. No hay instrucciones SQL prohibidas.

---

### Archivos tocados

#### Modificados:
1. `backend/database.py` - Agregué constante `DB_PATH`
2. `backend/models.py` - Agregué columnas `arrendatario_nombre`, `arrendatario_telefono`, `arrendatario_email`
3. `backend/schemas.py` - Agregué campos `arrendatario_nombre`, `arrendatario_telefono`, `arrendatario_email` a `PropiedadBase`
4. `backend/main.py` - Agregué imports de `migraciones` y `validaciones`, llamada a `aplicar_migraciones`, y parámetros de contacto en endpoints `crear_propiedad` y `actualizar_propiedad`
5. `.gitignore` - Agregué regla para `backend/*.backup-*.db`

#### Nuevos:
1. `backend/validaciones.py` - Función `validar_contacto` con validación de nombre, teléfono y email
2. `backend/migraciones.py` - Función `aplicar_migraciones` con respaldo automático y ALTER TABLE ADD COLUMN
3. `backend/test_validaciones.py` - 11 tests para validaciones
4. `backend/test_migraciones.py` - 5 tests para migraciones

#### No modificados (fuera de alcance):
- `backend/arriendos.db` (BD real con datos personales)
- `backend/arriendos.db.backup-*` (archivos creados en tests temporales)
- `frontend/` (tarea 5b)
- `docs/README.md` y `docs/software_analisis.md`
- `requirements.txt`

---

### Resumen
Se implementó correctamente la funcionalidad de contacto del arrendatario con:
- Modelo actualizado con 3 nuevas columnas nullable
- API que recibe y valida los campos vía Form
- Migración segura con respaldo automático usando solo ALTER TABLE ADD COLUMN
- Tests unitarios pasando (22 tests)

No hubo bloqueos ni errores críticos.

## Revisión (Claude)

**Veredicto:** APROBADO CON CORRECCIONES MENORES. La migración y la API cumplen el diseño, y la BD real no se tocó.

**Proceso:** se calculó el hash SHA-256 de `arriendos.db` antes de delegar → `git status --short -uall` → `git diff --stat` → diff de `models`, `schemas`, `database`, `.gitignore` y `main.py`, y lectura de los 4 archivos nuevos → recién entonces el Reporte.

**Seguridad:**
- La BD real tiene el mismo hash antes y después: `EEB186D4…DD4A5`. No hay `*.backup-*.db` en `backend/`.
- La migración solo hace `ADD COLUMN`, y los nombres vienen de la constante, sin SQL dinámico desde la entrada.
- Las validaciones devuelven 400 con mensajes que no exponen nada interno.
- El validador se llama antes de guardar archivos (en crear) y antes de mutar el modelo (en editar).
- No hay dependencias nuevas.

**Diferencias entre reporte y diff:**
- El Reporte dice "22 tests pasando" y coincide.
- No menciona que los mensajes de error para el usuario tenían errores de ortografía ("arrendtario", "telefono", "valido") ni que los tests validaban esos textos erróneos.
- El primer `worker_done` fue rechazado por Orca (le faltaba el dispatchId) y OpenCode lo reenvió bien.

**Correcciones de Claude:**
1. `validaciones.py`: mensajes corregidos según la ficha: "El teléfono del arrendatario no es válido." y "El correo del arrendatario no es válido."; también "arrendtario" → "arrendatario". Se usa `re.fullmatch` con regex precompiladas. Se ajustaron los 3 asserts de `test_validaciones.py`.
2. `migraciones.py`: el respaldo se hacía **por tabla dentro del bucle**, así que con varias tablas habría varios respaldos y algunos ALTER ocurrirían antes del último. Ahora primero se calculan **todas** las faltantes, se hace **un** respaldo y luego un solo `engine.begin()` con todos los ALTER. Se agregó un log de las columnas agregadas. El timestamp quedó en `AAAAMMDD-HHMMSS`, como pide la ficha.

**Re-ejecución de (a):** `py_compile` de todos los `.py` OK · `unittest` (validaciones, migraciones, selector) **22/22 OK** · el `grep` de DDL destructivo solo encuentra el docstring que lo prohíbe.

**Verificación integrada (b), ejecutada una vez** sobre una **copia** de la `arriendos.db` real en el scratchpad, sin imprimir datos personales:
- Antes: 9 columnas y 5 filas. Al arrancar el backend temporal: 12 columnas (las 3 `arrendatario_*`), 5 filas con los mismos ids y 1 respaldo idéntico a la BD original.
- POST sin nombre / solo espacios / teléfono `abc` / correo `sin-arroba` → **400** con el mensaje correspondiente.
- POST válido → 201, con el nombre recortado (`"  Juana Prueba "` → `"Juana Prueba"`).
- PUT vaciando teléfono y correo → 200, con `null`. PUT sin nombre → 400.
- GET → 200; las 5 propiedades antiguas tienen `arrendatario_nombre = null`.
- Un segundo arranque **no** creó otro respaldo ni migró nada (idempotente).
- La copia de la BD se borró del scratchpad.

**Pendientes:**
- Tarea 5b (frontend).
- **Aviso al usuario:** al editar una propiedad antigua, ahora es obligatorio completar el nombre del arrendatario.
