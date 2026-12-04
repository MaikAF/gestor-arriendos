# Informe de modo ausente

Iniciado el 2026-11-27. Claude actúa como supervisor y OpenCode implementa. Se agrega una entrada al cerrar cada tarea.

**Reglas aplicadas:** solo cambios reversibles en git. No hay commits: todo queda en el working tree para que lo revises. La `arriendos.db` real no se tocó; las verificaciones usan copias en un directorio temporal. Las tareas con datos sensibles, cambios irreversibles o decisiones de diseño tuyas quedan pendientes con propuesta.

**Estado al iniciar el modo ausente:** las Tareas 2 (README) y 3 (fecha dd/mm/aaaa) ya estaban terminadas y revisadas, sin commit. El detalle está en `docs/historial/`.

---

## Tarea 4 — Facilitar ruta de carpeta ✔️ (2026-11-27)

**Qué cambió:** junto al campo de la carpeta multimedia, en crear y editar, hay un botón **📂 Examinar…** que abre la ventana nativa "Seleccionar carpeta" de Windows y completa la ruta. El campo se sigue pudiendo escribir a mano.

**Cómo funciona:** el navegador no puede leer rutas reales del disco, así que el backend abre el diálogo. Ejecuta `backend/selector_carpeta.py` (tkinter, incluido en Python) como subproceso, sin shell, y devuelve la carpeta elegida.

**Archivos:**
- Nuevos: `backend/selector_carpeta.py`, `backend/test_selector_carpeta.py`, `frontend/src/components/FolderPicker.jsx`.
- Modificados: `backend/main.py` (endpoint `POST /api/seleccionar-carpeta`), `frontend/src/services/api.js`, `NewPropertyModal.jsx` y `EditPropertyModal.jsx`.

**Revisión de Claude:** OpenCode lo implementó bien en el backend, pero rompió detalles de la UI: se perdió una etiqueta, el placeholder mostraba barras dobles, se perdieron los estilos y el ícono del modal de edición. Claude los corrigió y cambió el código de timeout para evitar reintentos automáticos del navegador.

**Verificación:** tests 6/6 (Python) y 26/26 (JS), build OK. Con un backend temporal se comprobó que el diálogo real aparece y que **cancelar** devuelve "sin cambios". **Aceptar no se pudo automatizar**: Windows no dejó simular las teclas sobre el diálogo.

**👉 Para tu prueba:** crea o edita una propiedad, pulsa Examinar, elige una carpeta, guarda y ábrela desde la ficha con "📁 Abrir Carpeta de Videos en PC". Prueba también cancelar. La ventana puede abrirse detrás del navegador.

**Pendientes nuevos:** el endpoint se puede disparar desde otras webs (va a la tarea de seguridad); bug previo: al editar no se puede vaciar la carpeta. Detalle en `docs/pendientes.md` y la revisión completa en `docs/historial/tarea4_selector_carpeta.md`.

## Tarea 5a — Contacto del arrendatario: backend y migración ✔️ (2026-11-27)

**Qué cambió:** la API guarda el **nombre (obligatorio)**, el **teléfono** y el **correo (opcionales)** del arrendatario al crear y al editar, y valida el formato (errores 400 con mensaje en español).

**Base de datos:** se agregó `backend/migraciones.py`. Al iniciar la app, si faltan columnas:
1. copia tu BD a `backend/arriendos.backup-AAAAMMDD-HHMMSS.db` (ignorado en git);
2. agrega las 3 columnas con `ALTER TABLE ADD COLUMN`.

Nunca borra ni modifica datos, y solo corre una vez. **Tu `arriendos.db` real no se tocó**: el hash se verificó antes y después. La migración correrá la próxima vez que inicies la app.

**Archivos:**
- Modificados: `backend/models.py`, `schemas.py`, `database.py` (`DB_PATH`), `main.py` y `.gitignore`.
- Nuevos: `backend/migraciones.py`, `validaciones.py`, `test_migraciones.py` y `test_validaciones.py`.

**Revisión de Claude:** corregí la ortografía de los mensajes de error y la lógica de respaldo para que se haga un solo respaldo antes de cualquier cambio.

**Verificación:** 22/22 tests. Sobre una **copia** de tu BD: 5 propiedades intactas, 3 columnas nuevas, respaldo idéntico al original y una segunda ejecución sin cambios. Probé la API con datos ficticios: validaciones 400, altas y ediciones OK. La copia se borró.

**⚠️ Ten en cuenta:** al editar una propiedad antigua, la app pedirá el nombre del arrendatario, porque ahora es obligatorio.

## Tarea 5b — Contacto del arrendatario: pantallas ✔️ (2026-11-27) → **Tarea 5 completa**

**Qué cambió:**
- Crear y editar tienen una sección **👤 Arrendatario**: nombre obligatorio, teléfono y correo opcionales. Los errores se validan antes de enviar, con los mismos mensajes que el backend.
- La **ficha** muestra el arrendatario, con el teléfono y el correo como enlaces, y la **tarjeta** muestra su nombre.
- El **buscador** también busca por arrendatario.

**Archivos:**
- Nuevos: `frontend/src/utils/validaciones.js` y `validaciones.test.mjs`.
- Modificados: `NewPropertyModal.jsx`, `EditPropertyModal.jsx`, `PropertyModal.jsx`, `PropertyCard.jsx` y `App.jsx` (búsqueda).

**Revisión de Claude:** limpié imports sin uso y una clase contradictoria, y agregué los íconos de teléfono y correo que pedía la ficha. OpenCode **no llenó su Reporte** ni envió el aviso de término: lo verifiqué todo yo.

**Verificación:** 48/48 tests JS y build OK. Contra un backend temporal con BD de prueba: crear, editar una propiedad antigua completando el nombre, vaciar el correo y buscar funcionan. Tu BD real no se tocó.

**👉 Para tu prueba:** crea una propiedad con arrendatario; edita una antigua (te pedirá el nombre); revisa la ficha, la tarjeta y la búsqueda.

## ⚠️ INCIDENTE — Pérdida y recuperación de cambios (2026-11-27, ~16:50)

**Qué pasó:**
- El worker de OpenCode de la Tarea 5b ejecutó **`git stash`** a las 16:11:50, mientras inspeccionaba `formatters.js`. Su log lo confirma. Ese stash luego se aplicó y quedó como commit huérfano.
- A las 16:49:55, con los workers de la 6a y la 6b activos, **todos los archivos versionados modificados volvieron a su estado de HEAD**, probablemente por un `git checkout -- .` o `git restore`.
- También se **borraron** `DateInput.jsx` y `FolderPicker.jsx`, que no estaban versionados.
- No se pudo determinar cuál worker lo hizo, porque los logs están truncados.

**Qué NO se afectó:** tu `backend/arriendos.db` (el hash SHA-256 es idéntico), tus commits (HEAD sigue en `f1dbaf6`), `uploads/` y el resto de archivos no versionados.

**Cómo se recuperó:**
1. Se detuvieron **todos** los workers activos (5b, 6a y 6b).
2. Se guardó una instantánea del estado dañado en el scratchpad.
3. Se aplicó el commit huérfano `67f7ed0` (el stash de las 16:11), que traía el trabajo de las Tareas 3, 4, 5a y 5b.
4. Claude reconstruyó, a partir de los diffs revisados en la sesión: `formatters.js` (funciones de fecha de la Tarea 3), `api.js` (`seleccionarCarpeta`), `DateInput.jsx` y `FolderPicker.jsx` (ambos escritos por Claude), las correcciones de la revisión 5b y la documentación de la 5b.
5. **Verificación tras recuperar:** 44/44 tests de backend, 56/56 de frontend y build OK. Se guardó una instantánea del árbol restaurado.

**Medidas:**
- A partir de ahora, Claude implementa directamente lo que queda del modo ausente, sin workers en paralelo sobre el mismo árbol.
- Las fichas prohíben explícitamente `git stash`, `checkout`, `restore`, `reset` y `clean`.
- **Recomendación:** haz un commit (o crea una rama) apenas revises estos cambios, para que no dependan del working tree.

## Tarea 6 — Día de pago ✔️ (2026-11-27)

**Qué cambió:**
- Crear y editar tienen el campo obligatorio **"Día de Pago (1–31)"**. Si el mes no tiene ese día, se usa el último; por ejemplo, el 31 en febrero pasa al 28 o 29.
- Cuando faltan **5 días o menos**, la tarjeta muestra **💰 "El pago vence en N días." / "mañana." / "Hoy es día de pago."**, en ámbar o rojo. Si no hay aviso, muestra "Cobro: día N".
- La ficha tiene un bloque **💰 Pago mensual** con el día y el próximo cobro.
- El semáforo no cambia. Todavía no detecta si se pagó: eso depende de la Tarea 7.

**Cómo se hizo:**
- Se lanzaron 2 workers en paralelo (6a backend y 6b frontend). La 6a falló por límites de contexto de los modelos y la 6b quedó a medias.
- Durante esa etapa ocurrió **el incidente descrito arriba**.
- Claude **recuperó todo** y **terminó la implementación él mismo**, reutilizando lo que los workers dejaron en archivos no versionados (`pagos.py`, tests y validaciones), revisado y con una corrección: el día de pago ahora solo acepta dígitos.

**Archivos:**
- Nuevos: `backend/pagos.py` y `backend/test_pagos.py`.
- Modificados: `backend/models.py`, `schemas.py`, `main.py`, `migraciones.py`, `validaciones.py` y `test_validaciones.py`; `frontend/src/utils/validaciones.js` y su test; `NewPropertyModal.jsx`, `EditPropertyModal.jsx`, `PropertyCard.jsx` y `PropertyModal.jsx`.

**Verificación:** 45/45 tests de backend, 56/56 de frontend y build OK. Sobre una **copia** de tu BD: la migración agrega las 4 columnas con respaldo y tus 5 propiedades quedan intactas. Validaciones 400, avisos (hoy, en 3 días, sin aviso), ajuste del día 31 → 30/11 y semáforo intacto. Tu BD real no se tocó (hash verificado).

**👉 Para tu prueba:** al iniciar la app por primera vez se creará `backend/arriendos.backup-<fecha>.db` y se agregarán las columnas nuevas. Edita una propiedad antigua: te pedirá el nombre del arrendatario y el día de pago. Pon como día el de hoy o el de dentro de 2 o 3 días para ver el aviso 💰.

## Tarea 7 — Vinculación con planilla ⏸️ (pendiente de tu decisión)

No se implementó, porque la tarea pide consultarte las alternativas. La propuesta está en **`docs/propuesta_planilla.md`**: compara 4 enfoques (sincronizar con tu Excel, la app manda con exportar e importar, planilla nativa en la app, Excel como BD) en riesgo, complejidad y relación con la Tarea 6.

**Recomendación de Claude:** registrar los pagos en la app (planilla nativa), con importación inicial guiada de tu Excel y un botón "Exportar a Excel".

**Al final del documento hay 3 preguntas para ti.**

## Tarea 8 — Análisis de seguridad ✔️ (2026-11-27)

El informe está en **`docs/analisis_seguridad.md`**: 12 hallazgos con evidencia, riesgo y corrección. **No se aplicó ninguna corrección.** Lo más importante:
1. 🔴 **Datos personales versionados en git**: `arriendos.db`, las planillas con tu nombre en el archivo y `.env`. No pude verificar si el repositorio de GitHub es público. **Revísalo hoy.**
2. 🔴 La API escucha en `0.0.0.0` sin autenticación, y el CORS `*` permite que cualquier web que visites use la API.
3. 🟠 `shell=True` con una ruta del usuario, subidas sin validar el tipo (posible XSS) y dependencias con avisos de DoS.

Al final del informe hay un orden sugerido. Puedo implementar las correcciones reversibles como una tarea normal cuando lo apruebes.

---

## Resumen final del modo ausente

| Tarea | Estado |
|---|---|
| 2 README | ✔️ (antes del modo ausente) |
| 3 Fecha dd/mm/aaaa | ✔️ (antes del modo ausente) |
| 4 Selector de carpeta | ✔️ |
| 5 Contacto del arrendatario | ✔️ |
| 6 Día de pago | ✔️ |
| 7 Vinculación con planilla | ⏸️ Propuesta: `docs/propuesta_planilla.md` |
| 8 Análisis de seguridad | ✔️ Informe: `docs/analisis_seguridad.md` (correcciones sin aplicar) |

**Estado del repositorio:** todos los cambios están **sin commit** en el working tree de `main`. **Recomendación urgente:** revisa `git status` y haz un commit o crea una rama pronto, para que el trabajo no dependa del working tree (ver el incidente).

**Al iniciar la app por primera vez**, la migración crea `backend/arriendos.backup-<fecha>.db` y agrega 4 columnas. Tus datos se conservan.

**Prueba manual sugerida (todas las tareas):**
1. Inicia con `start-app.bat`.
2. Crea una propiedad: fechas dd/mm/aaaa, botón 📅, Examinar…, arrendatario y día de pago igual al de hoy o al de dentro de 2 días (verás el aviso 💰).
3. Edita una propiedad antigua: te pedirá el arrendatario y el día de pago.
4. Revisa la ficha (bloques 💰 y 👤), abre la carpeta y busca por el nombre del arrendatario.

---

# Modo ausente — 2026-12-03

**Reglas aplicadas:** las mismas de antes. Solo cambios reversibles y **sin commits**: todo queda en el working tree de `claude-dev`. No se tocó la BD real; lo irreversible queda para ti.

## Cierre de la purga del historial ✔️
- **Carpeta limpia:** en `C:\dev\gestor-arriendos` (el clon limpio) copié desde `gestor-arriendos-viejo` las BD (`arriendos.db` y sus respaldos), `backend\uploads\` (2 contratos, 2 portadas y 1 planilla), `backend\venv` y `frontend\node_modules`. Se trabaja en la rama `claude-dev`.
- **Comprobado:** 109 tests OK, la API devuelve tus 5 propiedades y las portadas cargan.
- **Documentación:** `analisis_seguridad.md` marca el hallazgo 1 como corregido. En `pendientes.md` taché la purga, `arriendos.db` en `main`, el README (GitHub muestra `docs/README.md` en la portada del repositorio, así que se queda en `docs/`), los datos de ejemplo (ficticios) y los worktrees de Orca.
- **👉 Tú:** cuando confirmes que todo funciona, borra `C:\dev\gestor-arriendos-viejo` y `C:\dev\gestor-arriendos-respaldo.git`, que todavía contienen los datos personales. Decide también qué hacer con la rama local `MaikAF/read-claude-md-instructions`.

## Tarea 9 — Pendientes de arranque, interfaz y diálogo ✔️ (pendiente de tu prueba manual)
**Qué cambió:**
- **`install.bat` (nuevo):** instala todo con doble clic. Comprueba Python 3.12, crea o reutiliza `backend\venv`, instala el backend, comprueba Node.js e instala el frontend.
- **`start-backend.bat`:** avisa si falta el venv y ya **no usa `--reload`**. Para desarrollo está el nuevo `start-backend-dev.bat`, con `--reload`.
- **`start-frontend.bat`:** avisa si falta `node_modules`.
- **`create-shortcut.ps1`:** usa la carpeta del script en lugar de `C:\dev\gestor-arriendos`. Lo ejecuté y regeneré tu acceso directo del Escritorio. `Gestor Inmobiliario.lnk` salió de git (está preparado como borrado) y `*.lnk` está en `.gitignore`.
- **Diálogo "Examinar":** ahora intenta ponerse delante del navegador (`lift()` y `focus_force()`).
- **"⚠️ Requieren Atención":** ahora también incluye las propiedades con **meses de atraso**, igual que el contador y la tarjeta "Requieren Acción". La búsqueda también encuentra por estado de pago ("atraso").
- **"Editar propiedad":** los campos de fecha tienen el mismo estilo que los demás campos.
- **`software_analisis.md`:** la sección 5 ya no lista números de línea, que quedaban desactualizados.

**Cómo se hizo:** dos workers de OpenCode en worktrees separados creados desde `claude-dev` (9a: scripts y diálogo; 9b: frontend). Al principio fallaron porque **OmniRoute** (el proxy de modelos) estaba detenido; lo inicié y retomaron.

**Revisión de Claude:**
- **9b:** aprobada sin cambios.
- **9a:** los 4 `.bat` tenían errores. Un `)` dentro de los mensajes cerraba los bloques `if`, un mensaje equivocado y un mensaje de error que aparecía al cerrar el backend. Los reescribí yo.

**Verificación:**
- Los scripts sin venv ni `node_modules` avisan y salen con código 1.
- `install.bat` sobre tu instalación: OK, sin cambiar `package.json` ni `package-lock.json`.
- Tests: 109 OK en Python y 84 OK en JS. Build OK.
- `start-app.bat` levanta los dos servidores, con uvicorn sin `--reload`.
- El acceso directo apunta bien.

El detalle está en `docs/opencode_instructions.md`.

**👉 Para tu prueba** (sección "Prueba manual" de la ficha):
1. Examinar aparece delante del navegador.
2. Una propiedad con 1 mes de atraso aparece en "Requieren Atención" y suma en los contadores. Deshaz el cambio después.
3. Los campos de fecha en "Editar propiedad" se ven como los demás.
4. La app abre desde el acceso directo.

**No se hizo:** tests de componentes React, porque requieren agregar dependencias (Vitest) y lo decides tú.

**Nuevos pendientes:** el aviso de npm sobre `esbuild`, `timeout` en `start-app.bat` con la entrada redirigida, y OmniRoute escuchando en `0.0.0.0` sin API key (fuera del proyecto). Ver `docs/pendientes.md`.

**Estado del repositorio:** los cambios están **sin commit** en `claude-dev`. Revisa `git status` y haz el commit cuando apruebes la prueba manual.
