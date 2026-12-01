# Ficha OpenCode — Tarea 7: Control de atraso y botón "Renta pagada"

> Fichas anteriores en `docs/historial/` (la anterior es `seguridad23_red.md`). Esta tarea **reemplaza** la idea original de "vincular la planilla": **el usuario decidió no sincronizar el Excel** (2026-11-29). Las alternativas descartadas están en `docs/propuesta_planilla.md`.
>
> Se divide en tres entregas, **una por worker y en este orden**, cada una revisada por Claude antes de lanzar la siguiente:
> - **7a: backend** (este worker si no se indica otra cosa).
> - **7b: formularios** (crear y editar).
> - **7c: tarjeta, botón, animación y "Deshacer"**.

## Contexto mínimo
- Cada propiedad ya tiene `dia_pago` (1–31). `backend/pagos.py` calcula `proxima_fecha_pago` y el aviso de cobro (0 a 5 días antes). Lee `docs/software_analisis.md`, secciones 3, 4 y 9 ("Agregar un campo a la propiedad").
- Hoy la app no sabe si se pagó. Lo que pidió el usuario:
  - al agregar una propiedad se indica si está **al día** o lleva **X meses de atraso**;
  - cada tarjeta tiene un botón **"Renta pagada"**, y cada vez que se presiona el atraso baja en 1;
  - el atraso se puede **editar a mano**, para corregir un toque por error o un pago de varios meses en una sola transferencia;
  - el sistema debe ser fácil de entender, y presionar el botón debe mostrar una **animación notoria** para que un toque accidental no pase inadvertido.

## Diseño general (las tres entregas)

### Idea central: guardar "pagado hasta", no un contador
No se guarda el número de meses de atraso, porque habría que subirlo cada mes con un proceso en segundo plano. Se guarda **el último mes cubierto**, `pagado_hasta = "YYYY-MM"`, y el atraso se **calcula** en cada respuesta:

```
ultimo_periodo_vencido = el mes más reciente cuya fecha de cobro (día de pago ajustado al largo del mes) es ESTRICTAMENTE anterior a hoy
meses_atraso = meses entre pagado_hasta y ultimo_periodo_vencido   (si es negativo, es pago adelantado)
```
- El día de pago **no** cuenta como atraso: ese día se muestra el aviso "Hoy es día de pago." y el atraso sube al día siguiente.
- "Renta pagada" → `pagado_hasta` avanza 1 mes. "Deshacer" → retrocede 1 mes.
- Editar el atraso a `N` → `pagado_hasta = ultimo_periodo_vencido − N meses`.
- Es coherente con `proxima_fecha_pago`, porque el mes del próximo cobro siempre es `ultimo_periodo_vencido + 1`. Por eso **si `meses_atraso < 0`, el próximo cobro ya está pagado y no se muestra `aviso_pago`**.

### Estados (textos exactos, con tildes)
| `meses_atraso` | `estado_pago.codigo` | `estado_pago.mensaje` |
|---|---|---|
| `None` (propiedad antigua o sin `dia_pago`) | `sin_registrar` | `Estado de pago sin registrar.` |
| `0` | `al_dia` | `Al día.` |
| `1` | `atrasado` | `1 mes de atraso.` |
| `n > 1` | `atrasado` | `{n} meses de atraso.` |
| `-1` | `adelantado` | `1 mes pagado por adelantado.` |
| `-n` (n > 1) | `adelantado` | `{n} meses pagados por adelantado.` |

Rango permitido para `meses_atraso`: de **-12 a 120**.

---

## 7a — Backend

### Diseño
1. **Nuevo `backend/atraso.py`**. Es puro: no importa `main`, `database`, `models` ni `fastapi`. Puede importar de `pagos.py` si le sirve.
   ```python
   ATRASO_MIN, ATRASO_MAX = -12, 120

   def fecha_cobro(anio: int, mes: int, dia_pago: int) -> date        # día ajustado al último del mes (calendar.monthrange)
   def ultimo_periodo_vencido(dia_pago: int, hoy: date) -> str       # "YYYY-MM": el mes de hoy si fecha_cobro(...) < hoy; si no, el mes anterior (enero → diciembre del año anterior)
   def sumar_meses(periodo: str, n: int) -> str                      # "2026-12" + 1 → "2027-01"; n puede ser negativo
   def diferencia_meses(desde: str, hasta: str) -> int               # hasta − desde, en meses
   def meses_atraso(pagado_hasta: Optional[str], dia_pago: Optional[int], hoy: date) -> Optional[int]   # None si falta alguno de los dos
   def pagado_hasta_desde_atraso(meses: int, dia_pago: int, hoy: date) -> str
   def estado_pago(meses: Optional[int]) -> dict                     # {"codigo", "mensaje"} según la tabla
   ```
   Si `pagado_hasta` no cumple `^[0-9]{4}-(0[1-9]|1[0-2])$`, `meses_atraso` devuelve `None` (no lanza).
2. **`backend/validaciones.py`**: `validar_meses_atraso(valor) -> int`.
   - Vacío o `None` → `ValueError("Los meses de atraso son obligatorios.")`.
   - Si no cumple la regex `^-?[0-9]{1,3}$` o queda fuera de -12..120 → `ValueError("Los meses de atraso deben ser un número entero entre -12 y 120.")`.
   - Aplica `strip()` antes de validar (`" 5 "` se acepta, igual que en `validar_dia_pago`). Rechaza `"+5"`, `"1_0"`, `"١٢"` y `"2.5"`.
3. **`backend/models.py`**: `pagado_hasta = Column(String, nullable=True)`. **`backend/migraciones.py`**: agrega `("pagado_hasta", "VARCHAR")` a `COLUMNAS_ADITIVAS["propiedades"]`. **No** hagas UPDATE de filas existentes: quedan `NULL` → `sin_registrar`.
4. **`backend/schemas.py`**:
   - nuevo `EstadoPago(BaseModel)` con `codigo: str` y `mensaje: str`;
   - `PropiedadResponse` agrega `pagado_hasta: Optional[str] = None`, `meses_atraso: Optional[int] = None` y `estado_pago: Optional[EstadoPago] = None`;
   - **no** lo agregues a `PropiedadBase`.
5. **`backend/main.py`** (cambios puntuales):
   - `_armar_respuesta`: calcula `meses_atraso` y `estado_pago` con `date.today()`. Si `meses_atraso` no es `None` y es `< 0`, fuerza `aviso_pago = None`. `proxima_fecha_pago` no cambia.
   - `POST /api/propiedades` y `PUT /api/propiedades/{id}`: nuevo `meses_atraso: Optional[str] = Form(None)`, **obligatorio en ambos**. Se valida junto a `validar_dia_pago` (400 con el mensaje). Luego `propiedad.pagado_hasta = pagado_hasta_desde_atraso(valor, dia_pago_valor, date.today())`. En el PUT se recalcula siempre: si no cambió el número, queda igual; si cambió `dia_pago`, se conserva el atraso que ve el usuario.
   - **Nuevo** `POST /api/propiedades/{id}/registrar-pago`, `response_model=schemas.PropiedadResponse`, con `cantidad: str = Form("1")`:
     - 404 si la propiedad no existe (mismo texto que los otros endpoints);
     - `cantidad` distinto de `"1"` o `"-1"` → 400 `"La cantidad debe ser 1 o -1."`;
     - `pagado_hasta` o `dia_pago` en `NULL`, o `pagado_hasta` inválido → 409 `"Primero registra el estado de pago en Editar."`;
     - si el nuevo atraso queda fuera de -12..120 → 400 `"No se puede registrar: el adelanto máximo es de 12 meses."` (o `"No se puede deshacer: el atraso máximo es de 120 meses."` con `-1`);
     - si todo está bien, `pagado_hasta = sumar_meses(pagado_hasta, cantidad)`, `commit` y `_armar_respuesta`.
6. **Tests nuevos** en `backend/test_atraso.py` (`unittest`, fechas fijas, nunca `date.today()`). Como mínimo:
   - `dia_pago=5`, hoy `2026-12-05` → `ultimo_periodo_vencido = "2026-11"` (el día de pago no está vencido); hoy `2026-12-06` → `"2026-12"`;
   - `dia_pago=10`, hoy `2027-01-05` → `"2026-12"` (cambio de año);
   - `dia_pago=31`: hoy `2027-03-01` → `"2027-02"` (febrero ajustado al 28); hoy `2028-02-29` → `"2028-01"` (bisiesto, el cobro es ese día);
   - `sumar_meses("2026-12", 1) == "2027-01"`, `sumar_meses("2027-01", -1) == "2026-12"` y `sumar_meses("2026-05", -17) == "2024-12"`;
   - ida y vuelta: para `N` en `-12, -1, 0, 1, 7, 120`, `meses_atraso(pagado_hasta_desde_atraso(N, d, hoy), d, hoy) == N`;
   - el atraso **sube solo**: con `pagado_hasta` fijo y `dia_pago=5`, el 2026-12-05 da 0 y el 2026-12-06 da 1;
   - `meses_atraso` con `None` o `"2026-13"` → `None`;
   - `estado_pago` para `None`, 0, 1, 3, -1 y -4, con los textos exactos de la tabla.

   En `backend/test_validaciones.py`, agrega casos de `validar_meses_atraso`: válidos (`"0"`, `"-12"`, `"120"`, `" 3 "`) e inválidos (`""`, `None`, `"-13"`, `"121"`, `"+5"`, `"1_0"`, `"١٢"`, `"2.5"` y `"abc"`).

### Archivos permitidos (7a)
- `backend/atraso.py` y `backend/test_atraso.py` (nuevos)
- `backend/validaciones.py` y `backend/test_validaciones.py`: solo agregar
- `backend/models.py`, `backend/migraciones.py` y `backend/schemas.py`: solo agregar
- `backend/main.py`: imports, `_armar_respuesta`, los dos `Form` + asignación en crear y editar, y el endpoint nuevo
- `docs/opencode_instructions.md`: solo la sección "Reporte"

**Fuera de alcance (7a):** todo `frontend/`, la planilla (`/api/hoja-calculo`), el semáforo `alerta`, el filtro "Atención" y un historial de pagos.

### Criterios de aceptación (7a)
**(a) Los verifica OpenCode:**
- [ ] `cd backend; py -3.12 -m unittest discover` pasa. Pega el resumen.
- [ ] `py -3.12 -c "import ast;ast.parse(open('backend/main.py',encoding='utf-8').read())"` no da error.
- [ ] `grep -n "registrar-pago\|meses_atraso\|pagado_hasta" backend/main.py` muestra el endpoint, los dos `Form` y `_armar_respuesta`. Pega la salida.
- [ ] `grep -n "date.today" backend/atraso.py` no da salida.
- [ ] `git status --short` y `git diff --stat` muestran solo los archivos permitidos.

**(b) Los verifica Claude** (con `TestClient` sobre una **copia** de `backend/` y de la BD):
- La migración agrega `pagado_hasta`, crea el respaldo y deja las filas existentes en `sin_registrar`.
- POST con `meses_atraso=2` → la respuesta trae `meses_atraso: 2` y `atrasado`. Sin `meses_atraso` → 400.
- `registrar-pago` dos veces → `al_dia`, y una vez más → `adelantado` y `aviso_pago: null`. Con `cantidad=-1` vuelve a `al_dia`. Con `cantidad=5` → 400. Sobre una propiedad antigua → 409.
- PUT cambiando solo el nombre conserva el atraso.

---

## 7b — Frontend: formularios (después de aprobar la 7a)

### Diseño
- **`frontend/src/utils/validaciones.js`**: `validarMesesAtraso(valor)` con las mismas reglas y mensajes que `validar_meses_atraso`, más tests en `validaciones.test.mjs`.
- **Nuevo `frontend/src/components/AtrasoInput.jsx`**. Es un campo "Estado de pago *" que el usuario entienda sin explicación:
  - botones **−** y **+** a los lados de un número editable, de -12 a 120;
  - debajo, en vivo: "🟢 Al día" (0), "🔴 3 meses de atraso" (>0) o "🔵 1 mes pagado por adelantado" (<0), con colores verde, rojo y azul;
  - un atajo **"Está al día"** que lo deja en 0;
  - ayuda: "Cuántas rentas vencidas debe hoy. Si pagó por adelantado, usa números negativos.";
  - props: `value`, `onChange` y `size` (`'md'` para crear y `'sm'` para editar, para no repetir el pendiente de estilos de `DateInput`).
- **`NewPropertyModal.jsx`**: el campo arranca en `0` y se envía `meses_atraso` en el `FormData`.
- **`EditPropertyModal.jsx`**: se precarga con `property.meses_atraso`. Si es `null`, el campo queda vacío y aparece la nota ámbar "Esta propiedad no tiene estado de pago registrado. Indica cuántos meses debe." (el mismo patrón de `dia_pago`). Se envía siempre.
- Validación en el cliente antes de enviar, con el error mostrado igual que los demás campos.

### Archivos permitidos (7b)
`utils/validaciones.js`, `utils/validaciones.test.mjs`, `components/AtrasoInput.jsx` (nuevo), `components/NewPropertyModal.jsx` y `components/EditPropertyModal.jsx`, además del Reporte.

### Criterios (7b)
- (a) `cd frontend; node --test src/utils/validaciones.test.mjs` pasa; `npm run build` funciona; `git status` muestra solo los archivos permitidos.
- (b) Claude: crear con 0 y con 3, editar y cambiar el atraso, y comprobar que la API refleja el valor.

---

## 7c — Frontend: tarjeta, botón y animación (después de aprobar la 7b)

### Diseño
- **`services/api.js`**: `registrarPago(id, cantidad = 1)` → `POST /api/propiedades/{id}/registrar-pago` con `FormData`. Devuelve la propiedad actualizada.
- **`PropertyCard.jsx`**:
  - **Contador** visible: un badge grande con el estado, rojo con el número si hay atraso, verde si está al día, azul si está adelantado y gris si no hay registro.
  - **Botón "✔ Renta pagada"** con un `onClick` que hace `e.stopPropagation()` (la tarjeta entera abre la ficha).
  - Sin registro, el botón está deshabilitado y su tooltip dice "Registra el estado de pago en Editar".
  - **Anti doble toque:** el botón se deshabilita mientras la petición está en curso y 1,5 s después.
- **Animación (lo pidió el usuario):** al registrar el pago con éxito:
  1. la tarjeta muestra un **destello verde**: anillo `ring` esmeralda y un `scale` leve, con un pulso de unos 1,2 s;
  2. el número del contador hace un **"pop"**: escala 1,4 → 1;
  3. aparece un **"−1" flotante** que sube y se desvanece sobre el contador;
  4. sale un **toast** de éxito: "💰 Pago registrado — {nombre}: {estado_pago.mensaje}", con un botón **"Deshacer"** visible 8 s, que llama a `registrarPago(id, -1)` y muestra un toast "Pago deshecho".

  Los keyframes van en `tailwind.config.js` o en `index.css`. Con `motion-reduce` se mantiene el destello de color, pero sin movimiento.
- **`Toast.jsx`**: dos props opcionales nuevas, `action {label, onClick}` y `duration` (por defecto 4000). Los toasts actuales no cambian.
- **`App.jsx`**: un handler `handleRegistrarPago(property, cantidad)` reemplaza la propiedad en el estado con la respuesta, sin recargar la lista. Los errores 400 y 409 muestran el `detail` del backend.
- **`PropertyModal.jsx`**: el bloque "💰 Pago mensual" agrega el estado (`estado_pago.mensaje`) y un texto de ayuda. El botón vive solo en la tarjeta.

### Archivos permitidos (7c)
`services/api.js`, `components/PropertyCard.jsx`, `components/PropertyModal.jsx`, `components/Toast.jsx`, `App.jsx`, `index.css` o `tailwind.config.js`, además del Reporte.

### Criterios (7c)
- (a) `npm run build` funciona y `git status` muestra solo los archivos permitidos.
- (b) Claude y el usuario: al presionar el botón, la animación y el toast se notan y el contador baja; "Deshacer" lo revierte; un doble clic rápido registra un solo pago; tocar el botón no abre la ficha.

---

## Instrucciones para OpenCode
- Haz **solo la entrega que te asignaron** (7a, 7b o 7c).
- Máximo 3 intentos por error. Si te bloqueas, para y anótalo en el Reporte.
- No dejes procesos largos corriendo. **No ejecutes `uvicorn`** ni `npm run dev`, ni importes `backend/main.py`.
- **No hagas commits.** **Prohibido** usar `git stash`, `checkout`, `restore`, `reset`, `clean`, `add` o `commit`, o cualquier git que escriba. Solo puedes usar `git status`, `git diff` y `git show HEAD:<ruta>`.
- No toques `backend/arriendos.db`, `backend/uploads/` ni `frontend/.env`.
- Edita con cambios puntuales: no reescribas archivos completos.
- Copia los mensajes textualmente desde esta ficha, con tildes.
- Completa la sección "Reporte" con evidencia (la salida real de los comandos). Si no pudiste verificar algo, escribe "no probado". No uses ✅ sin evidencia.
- Al terminar, envía `worker_done` **con el dispatchId** y un informe de cambios: archivos, resumen y evidencia.

## Reporte (OpenCode)
- **7a:** el worker (dispatch `ctx_054ea906557a`, worktree `workspaces/gestor-arriendos/tarea7a-backend`) implementó todo el diseño, pero **terminó sin `worker_done` y sin Reporte**. Su último mensaje fue un resumen en el chat ("Tarea 7a Backend — Implementación Completada…"), sin la evidencia de los criterios (a).
- **7b:** el worker (dispatch `ctx_e97904abdc88`, worktree `tarea7b-formularios` sobre `2e8ed91`) implementó `validarMesesAtraso` con sus tests, `AtrasoInput.jsx` y los cambios en los dos modales. Luego **se cayó por un error del enrutador** (`groq/allam-2-7b`: `max_tokens` > 4096), sin Reporte ni `worker_done`. Claude lo detuvo con `worker-stop`.
- **7c:** el worker (dispatch `ctx_b8338bc9ea0e`, worktree `tarea7c-tarjeta` sobre `2023d00`) **envió `worker_done`**: 8 archivos permitidos, `npm run build` funciona y `node --test` pasa 70/70.

## Revisión (Claude)

### 7a — 2026-11-29
**Veredicto:** APROBADO, con correcciones de Claude. Los cambios ya se llevaron a `claude-dev` (sin commit).

**Reporte frente al diff:** no hubo reporte que contrastar. El diff toca solo los 8 archivos permitidos. La BD real no cambió: SHA-256 `eeb186d4…dd4a5`, igual antes y después.

**Correcciones:**
1. **Bug en los límites de `registrar-pago`:** calculaba `nuevo_atraso = atraso + cantidad`, pero pagar *resta* atraso. Con -12 de adelanto dejaba registrar un pago más (quedaba en -13), y "Deshacer" habría superado los 120 meses. Ahora se usa `atraso − cantidad`.
2. **Nombre ocultado en `main.py`:** el parámetro `meses_atraso` de crear y editar ocultaba la función del mismo nombre. Se importa como `calcular_meses_atraso`.
3. **`atraso.py`:** `re.match(...$)` aceptaba `"2026-11\n"`. Se cambió a `re.fullmatch`.
4. **`test_migraciones.py`** (fuera de la lista de permitidos, un error de la ficha): 3 tests asumían que había exactamente 4 columnas aditivas. Ahora usan `len(COLUMNAS_ADITIVAS["propiedades"])` y el modelo de prueba incluye `pagado_hasta`.
5. **Base del worktree equivocada:** `worktree new-child` lo creó desde `main` (37e8d77) y no desde `claude-dev`, así que le faltaban "punto de prueba" y "Ajuste CORS". El diff se llevó a `claude-dev` con `git apply -C1`, que solo necesitó reducir el contexto del hunk de imports.

**Verificación (a)**, sobre `claude-dev` después de aplicar: `py -3.12 -m unittest discover` → `Ran 93 tests … OK`.

**Verificación integrada (b)**, con `TestClient` sobre una copia de `backend/` y de la BD real:
- **Migración:** agrega `pagado_hasta` con 1 respaldo, y las 5 propiedades existentes quedan en `sin_registrar`.
- **Crear:** POST sin `meses_atraso` → 400 "Los meses de atraso son obligatorios."; con `meses_atraso=2` → 201, `atrasado` y `pagado_hasta 2026-09`.
- **Pagar y deshacer:** pago → 1, pago → 0 (`al_dia`) y pago → -1 (`adelantado`, `aviso_pago null`). Deshacer → 0.
- **Rechazos y errores:**
  - `cantidad=5` → 400;
  - ID inexistente → 404;
  - pagar con -12 → 400 "No se puede registrar: el adelanto máximo es de 12 meses.";
  - deshacer con 120 → 400 "No se puede deshacer: el atraso máximo es de 120 meses.";
  - propiedad antigua → 409 "Primero registra el estado de pago en Editar.".
- **Editar:** PUT cambiando solo el nombre conserva el atraso; PUT con -13 → 400.
- **Seguridad:** `Origin: http://evil.com` → 403 (la verificación de origen sigue activa).

**Pendientes:** ver `docs/pendientes.md` ("Detectados en la revisión de la Tarea 7a").

### 7b — 2026-11-29
**Veredicto:** APROBADO, con correcciones de Claude. Los cambios ya se llevaron a `claude-dev` (sin commit).

**Reporte frente al diff:** no hubo reporte. El diff toca los 5 archivos permitidos. Además, el worker dejó en su worktree `frontend/patches/` (scripts de edición sueltos) y un `package-lock.json` vacío en la raíz. **No se copiaron.**

**Correcciones:**
1. **`EditPropertyModal`:** importaba `validarMesesAtraso`, pero no validaba antes de enviar. Se agregó la validación, con el mismo patrón que `validarDiaPago`.
2. **`AtrasoInput.jsx`, reescrito:**
   - el plural del adelanto salía "pagad**oos**";
   - el botón "Está al día" mostraba solo "0";
   - el error de validación nunca se veía, porque estaba dentro del bloque que se oculta cuando hay error;
   - el valor se copiaba en cinco estados internos más dos `useEffect`.

   Ahora es un componente controlado sin estado propio. La etiqueta se calcula a partir de `value`, y se mantienen los estilos `sm` y `md`.

**Verificación (a)**, en `claude-dev`:
- `node --test src/utils/validaciones.test.mjs src/utils/formatters.test.mjs` → `tests 70, pass 70, fail 0`.
- `npm run build` → `✓ built in 4.11s`.

**Verificación (b), prueba de humo:** `AtrasoInput` compilado con `vite build --ssr` y renderizado con `renderToStaticMarkup`, con `size="sm"`:

| Valor | Resultado |
|---|---|
| `"0"` | 🟢 Al día |
| `"1"` | 🔴 1 mes de atraso |
| `"3"` | 🔴 3 meses de atraso |
| `"-1"` | 🔵 1 mes pagado por adelantado |
| `"-4"` | 🔵 4 meses pagados por adelantado |
| `""` y `"-"` | sin etiqueta ni error |
| `"-13"` y `"121"` | el mensaje de rango |

El envío de `meses_atraso` al backend ya se probó en la 7a.

**No probado** (Claude no tiene navegador): la interacción real en los modales. Queda para la prueba manual del usuario, al final de la 7c.

### 7c — 2026-11-30
**Veredicto:** APROBADO, con correcciones de Claude. Los cambios ya se llevaron a `claude-dev` (sin commit).

**Reporte frente al diff:** los archivos coinciden con el informe. Pero el informe decía "completado" y el diff tenía **4 defectos funcionales** que ni el build ni los tests detectan:
1. **`api.js` (grave):** `body: new FormData().append(...)` envía `undefined`, porque `append` no devuelve el FormData. El backend usaba entonces `cantidad="1"`, así que **"Deshacer" registraba otro pago**. Se corrigió armando el FormData antes del `fetch`.
2. **`App.jsx`:** faltaba el toast "💰 Pago registrado" con la acción "Deshacer" (8 s) y el toast "Pago deshecho", que eran el núcleo de la protección contra toques accidentales. Se agregaron.
3. **`Toast.jsx`:** el botón X solo aparecía cuando había una acción, y en ese caso ejecutaba la acción. El resto de los toasts quedaba sin X, y "Deshacer" era una X sin texto. Ahora la X siempre cierra, y la acción es un botón aparte con su `label`.
4. **`PropertyCard.jsx`:** dos `className` usaban una plantilla anidada (`` ${`…`} ``), que mete el código como texto literal en las clases: el botón nunca se veía deshabilitado y el aviso de cobro perdía el color. Se corrigió.

   Además, el contador ponía "3 meses de atraso" en `text-3xl` y repetía el mensaje. Ahora muestra el número grande ("3", "✓" o "+2") y un texto corto, y el botón dice "Renta pagada" junto al ícono ✔, para no duplicarlo.

**Verificación (a)**, en `claude-dev`: `npm run build` → `✓ built in 3.01s`; `node --test …` → `pass 70, fail 0`.

**Verificación integrada (b):** uvicorn real en `127.0.0.1:8011` sobre una copia de la BD, y `services/api.js` ejecutado en Node, con solo `VITE_API_URL` sustituida:
- crear con atraso 2 → "2 meses de atraso.";
- `registrarPago(id)` → "1 mes de atraso.";
- `registrarPago(id, -1)` → "2 meses de atraso." (deshacer funciona);
- ID inexistente → `Error("No se encontró la propiedad con ID 999999")`.

**No probado:** la animación, el cooldown y el `stopPropagation` en un navegador. Son parte de la prueba manual del usuario.

**Nota:** durante la revisión, el hash de `backend/arriendos.db` cambió. Fue por la prueba manual del usuario: el backend arrancó a las 19:01 de 2026-11-30, migró la BD (con el respaldo `arriendos.backup-20261130-190121.db`) y registró el estado de una propiedad. Las pruebas de Claude usaron siempre copias de la BD.

### Prueba manual pendiente (usuario)
1. **Botón y animación:** presiona "Renta pagada" en una propiedad atrasada. Debe verse el destello verde, el "−1" que sube y el toast con "Deshacer", y el contador debe bajar.
2. **Deshacer:** pulsa "Deshacer". El contador vuelve a subir y aparece el toast "Pago deshecho".
3. **Doble toque:** un doble clic rápido registra un solo pago.
4. **No abre la ficha:** tocar el botón no abre la ficha de la propiedad.
5. **Propiedad antigua:** muestra "Sin registrar" y el botón está deshabilitado. Edítala, indica los meses de atraso y comprueba que el botón se habilita.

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
