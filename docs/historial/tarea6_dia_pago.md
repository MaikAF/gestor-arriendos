# Ficha OpenCode — Tarea 6: Día de pago (6a backend + 6b frontend)

> Fichas anteriores en `docs/historial/`. La ficha detallada de la 6b está en `docs/historial/tarea6b_ficha_frontend.md`.
> **Nota:** la ficha original de la 6a se perdió en el incidente del 2026-11-27 (ver `docs/informe_ausente.md`). Esta es su reconstrucción resumida, junto con la revisión.

## Resumen de la ficha 6a (backend)
- `models.Propiedad.dia_pago = Column(Integer, nullable=True)`. Migración aditiva `("dia_pago", "INTEGER")` en `COLUMNAS_ADITIVAS`.
- `validar_dia_pago(valor)` en `validaciones.py`:
  - vacío o `None` → `"El día de pago es obligatorio."`;
  - no entero o fuera de 1..31 → `"El día de pago debe ser un número entre 1 y 31."`.
- `backend/pagos.py`:
  - `proxima_fecha_pago(dia, hoy)` ajusta el día al último del mes y pasa al mes siguiente si la fecha ya pasó, incluido diciembre → enero;
  - `calcular_aviso_pago(dia, hoy)` → `(fecha, aviso | None)`, con aviso solo si faltan entre 0 y 5 días (`AVISO_PAGO_DIAS = 5`);
  - mensajes: "Hoy es día de pago.", "El pago vence mañana." y "El pago vence en {n} días.".
- API: `Form dia_pago`, obligatorio en POST y PUT (400 si falla). La respuesta agrega `dia_pago`, `proxima_fecha_pago` y `aviso_pago {dias_restantes, mensaje}`. El helper `_armar_respuesta` se usa en GET, POST y PUT. El semáforo `alerta` no cambia.
- Tests: `test_pagos.py` (fechas fijas, febrero, bisiesto y cambio de año) y casos de `validar_dia_pago` en `test_validaciones.py`.

## Reporte (OpenCode)
- **6a:** el worker implementó `pagos.py`, `test_pagos.py`, la migración, `validar_dia_pago` con sus tests, y los cambios en `models`, `schemas` y `main.py`. Después **falló dos veces por límites de contexto de los modelos del enrutador** ("Input exceeds context window", "Response still truncated"), sin completar Reporte ni `worker_done`. Claude lo detuvo con `worker-stop`.
- **6b:** el worker implementó `validarDiaPago` con sus tests y empezó los componentes (en su último log arreglaba un error de sintaxis en `PropertyModal.jsx`). Claude lo detuvo durante el incidente, sin Reporte.
- Los cambios de ambos en archivos versionados **se perdieron en el incidente**, cuando alguien revirtió esos archivos a HEAD. Solo sobrevivieron sus archivos no versionados.

## Revisión (Claude)

**Veredicto:** APROBADO. Claude completó la implementación tras el incidente.

**Lo que se conservó de OpenCode:** `backend/pagos.py`, `backend/test_pagos.py`, `("dia_pago", "INTEGER")` en `migraciones.py`, `validar_dia_pago` y sus tests, `frontend/src/utils/validaciones.js` (`validarDiaPago`) y sus tests. Todo se revisó y es correcto.

**Lo que implementó Claude** (los archivos versionados que se habían perdido):
- `models.py` (`dia_pago`).
- `schemas.py` (`AvisoPago`, `dia_pago`, `proxima_fecha_pago` y `aviso_pago`).
- `main.py`: imports, el helper `_armar_respuesta` usado en los 3 endpoints, `Form dia_pago` y la validación junto a `validar_contacto`.
- Frontend:
  - campo "Día de Pago (1–31) *" en los dos modales, con texto de ayuda, precarga y nota ámbar para propiedades antiguas;
  - badge 💰 en la tarjeta: ámbar, o rojo si el pago es hoy; si no hay aviso, muestra "Cobro: día N";
  - bloque "💰 Pago mensual" en la ficha, con el día, el próximo cobro y el aviso.

**Correcciones a lo de OpenCode:**
1. `validar_dia_pago` usaba `int()`, que acepta `"+5"`, `"1_0"` y dígitos Unicode (`"١٢"`). Ahora exige la regex `[0-9]{1,2}`, la misma del frontend, y se agregó un test.
2. Se corrigieron nombres de tests engañosos en `test_pagos.py` (`test_dia_11_hoy_10_muestra_12_nov` y `test_dia_5_hoy_20_manana`). Las aserciones eran correctas.

**Re-ejecución (a):** backend con `unittest discover` → **45/45 OK** · frontend con `node --test` → **56/56** · `npm run build` ✓ · todos los componentes JSX importados · sin `dangerouslySetInnerHTML`.

**Verificación integrada (b), ejecutada una vez** sobre una **copia de la BD real**, con datos ficticios (la copia se borró después):
- La migración agregó `arrendatario_*` y `dia_pago`: 5 filas → 5 y 1 respaldo.
- POST sin día, vacío, `0`, `32`, `+5` o `abc` → **400** con el mensaje correspondiente.
- Día de hoy → `aviso` con 0 días, "Hoy es día de pago.". Hoy + 3 → "El pago vence en 3 días.". Hoy + 10 → sin aviso y `proxima` el mes siguiente.
- PUT con `dia_pago=31` en noviembre → `proxima = 2026-11-30` (ajuste al último día). PUT sin día → 400.
- GET: las 5 propiedades antiguas tienen `dia_pago`, `proxima` y `aviso` en `null`, y el semáforo sigue intacto.
- El hash de la BD real no cambió.
- **No probado:** el render en el navegador. Queda para la prueba manual.

**Pendientes:**
- La detección de si hubo pago depende de la Tarea 7 (planilla).
- Al editar una propiedad antigua se pedirán el día de pago y el nombre del arrendatario.

## Notas de entorno (errores repetibles)
- **PROHIBIDO para los workers:** `git stash`, `git checkout`, `git restore`, `git reset` y `git clean`, o cualquier comando git que modifique el working tree o el índice. Para ver el original de un archivo usa solo `git show HEAD:<ruta>` o `git diff`.
- No lances varios workers sobre el mismo working tree. Si hace falta paralelismo, usa `--worktree new-child`.
- Si un modelo del enrutador falla por contexto, el worker debe parar y reportar, no reintentar reescribiendo archivos completos.
- Windows: las rutas con espacios van siempre entre comillas. Ejecuta `npm` solo desde `frontend/`.
- Envía siempre `worker_done` **con el dispatchId** y completa el Reporte con evidencia.
- Copia los mensajes de error textualmente desde la ficha, con tildes. No ajustes un test para que acepte un texto mal escrito.
- No modifiques código que no pide la ficha. Nunca importes `backend/main.py` ni ejecutes `uvicorn` contra `backend/`.
- En React, un `useEffect` que sincroniza props con el estado local no debe depender del estado que el usuario edita, porque pisa lo que está escribiendo.
- En los atributos JSX con comillas, la barra invertida es literal. No dejes imports sin usar ni uses componentes sin importar (el build no lo detecta).
