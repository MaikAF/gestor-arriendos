# Propuesta — Tarea 7: Vinculación con la planilla

> Preparada por Claude en modo ausente (2026-11-27). **No se implementó nada**: la tarea pide consultarte las alternativas. Decide con las preguntas del final.

## Lo que hay hoy
- La app solo **lee** una planilla vinculada, por ruta o subida, y muestra una vista previa (`parse_hoja_calculo` en `backend/main.py`). No hay relación entre las filas de la planilla y las propiedades de la app.
- Tu planilla real (`Hoja1`, unas 38 filas × 18 columnas) tiene **una fila por propiedad** con `DIRECCION`, `ARRENDATARIO`, `ROL`, `AÑO DE ADQUISICION`, **una columna por mes (enero…diciembre)** con lo pagado y `total`. Solo se leyeron los encabezados, no los datos.
- Es decir, la planilla es sobre todo un **registro de pagos mensuales**, justo lo que necesita la Tarea 6 para saber "si hubo pago".
- La planilla de ejemplo (`Control_Arriendos_Ejemplo.xlsx`) tiene otra estructura (`ID, Inmueble, Arrendatario, Canon Mensual, Vigencia Hasta, Ultimo IPC, Estado Pago`), así que la solución debe admitir **mapeo de columnas** y no asumir nombres fijos.

## Alternativas

| | A. Sincronizar con tu Excel | B. La app manda + exportar e importar | C. Planilla nativa en la app | D. El Excel como base de datos |
|---|---|---|---|---|
| **Idea** | Mapear columnas ↔ campos y vincular cada fila a una propiedad. Al detectar cambios en el `.xlsx`, mostrar las diferencias y preguntar si aplicarlas; al editar o borrar en la app, preguntar si escribir en el `.xlsx`. | SQLite sigue siendo la fuente de verdad. "Exportar a Excel" genera una planilla con el formato que quieras; "Importar" lee un Excel, muestra las diferencias y aplicas las que elijas. | Una tabla `pagos` (propiedad, año, mes, monto, fecha) en la BD y una grilla tipo Excel en la app para registrar pagos. Exportas a `.xlsx` cuando quieras. Al inicio se importa tu Excel una sola vez. | Eliminar SQLite y leer o escribir todo en el `.xlsx`. |
| **Lo que pidió la tarea** (detectar cambios en ambos sentidos y preguntar) | ✅ Completo | 🟡 Manual: importar en lugar de detectar | 🟡 Sin Excel vivo; los cambios se hacen en la app | ✅ pero frágil |
| **Riesgo de dañar datos** | 🔴 Medio-alto: openpyxl reescribe el archivo y puede perder formatos condicionales, gráficos y validaciones; falla si el Excel está abierto (bloqueo de archivo) | 🟢 Bajo: nunca escribe en tu archivo original | 🟢 Bajo | 🔴 Alto |
| **Complejidad** | Alta: mapeo, vínculo fila↔propiedad, detección (mtime + hash por fila), diffs y escritura segura con respaldo | Media | Media | Alta, y rehacer la app |
| **Habilita la Tarea 6 (¿hubo pago?)** | Sí, leyendo la columna del mes | Sí, tras importar | **Sí, de forma nativa y confiable** | Sí |
| **Sigues usando Excel a diario** | Sí | Como reporte o respaldo | No (salvo exportar) | Sí |

### Detalles técnicos comunes (A, B o C)
- **Vínculo fila ↔ propiedad:** por una columna clave (`DIRECCION` ↔ nombre de la propiedad, o agregar una columna `ID_APP` a la planilla). Si no se agrega columna, la vinculación es por coincidencia de texto con confirmación manual la primera vez.
- **Detectar cambios en el Excel (A):** guardar `mtime` + hash por fila en la BD; al abrir la app, o cada N segundos mientras está abierta, comparar y mostrar un modal "La planilla cambió: X filas → ¿aplicar a la app?".
- **Escribir en el Excel (A):** respaldo `*.backup-<fecha>.xlsx` antes de cada escritura, aviso si el archivo está abierto, y solo modificar celdas de columnas mapeadas.

## Recomendación de Claude
**C + exportar de B.** Pasar los pagos a la app (tabla `pagos` y una grilla por año), con **importación inicial guiada de tu Excel** (mapeo de columnas + vista previa) y un botón **"Exportar a Excel"** con el mismo formato de tu planilla actual. Razones:
- Elimina el riesgo de corromper tu Excel y los conflictos de "archivo abierto".
- La Tarea 6 se vuelve confiable: el aviso de cobro puede saber si el mes ya está pagado.
- Mantienes Excel como respaldo o reporte cuando lo necesites.

Si prefieres **seguir editando en Excel todos los días**, la opción es **A**, implementada por fases:
1. Mapeo y vínculo, solo lectura, con diffs Excel → app.
2. Escritura app → Excel, con respaldo y confirmación.

## Preguntas para ti
1. ¿Quieres seguir registrando los pagos **en Excel** (→ A) o te sirve registrarlos **en la app** y exportar cuando necesites (→ C + B)?
2. ¿Se puede agregar una columna `ID_APP` a tu planilla para vincular filas sin ambigüedad, o la clave debe ser `DIRECCION`?
3. ¿Qué columnas de la planilla deben vincularse con la app? Por ejemplo: `ARRENDATARIO` ↔ nombre del arrendatario, `DIRECCION` ↔ nombre de la propiedad, meses ↔ pagos. ¿`ROL` y `AÑO DE ADQUISICION` se agregan como campos nuevos de la propiedad?
