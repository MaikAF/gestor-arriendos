# Ficha OpenCode — Tarea 6b: Día de pago (frontend)

> **Modo ausente:** el usuario no está. Ante cualquier duda, elige la opción más conservadora y anótala.
> La Tarea 6 se dividió en **6a (backend, `docs/opencode_instructions.md`)** y **6b (frontend, esta ficha)**. Se hacen **en paralelo**: el backend todavía puede no tener los campos mientras trabajas. **No toques nada de `backend/`**. Trabaja contra el contrato de abajo.

## Contexto mínimo
Frontend React en `frontend/src`. Arquitectura: `docs/software_analisis.md`. Ya existen:
- `src/utils/validaciones.js` con `validarContacto` (devuelve `null` o un mensaje) y sus tests en `validaciones.test.mjs`.
- Los modales `NewPropertyModal.jsx` y `EditPropertyModal.jsx`: estado `formData`, `handleChange`, validaciones en `handleSubmit` con `setErrorMsg`, armado del `FormData` y una sección "👤 Arrendatario" recién agregada.
- `PropertyCard.jsx` (tarjeta) y `PropertyModal.jsx` (ficha, con un bloque "👤 Arrendatario").
- `src/utils/formatters.js` con `formatDate(iso)` → `dd/mm/aaaa`. Úsala, **no la modifiques**.

## Contrato de API (compartido con la 6a)
- **Entrada:** `FormData` `dia_pago` (string con el número), en crear y editar. Es obligatorio y debe ser un entero de 1 a 31.
  - Si falta → 400 `"El día de pago es obligatorio."`.
  - Si no es entero o está fuera de rango → 400 `"El día de pago debe ser un número entre 1 y 31."`.
- **Salida** (cada propiedad):
  - `dia_pago: number | null`: `null` en las propiedades antiguas.
  - `proxima_fecha_pago: "YYYY-MM-DD" | null`.
  - `aviso_pago: {dias_restantes: number, mensaje: string} | null`: no es `null` solo cuando faltan 0 a 5 días.
  - Mensajes: `"Hoy es día de pago."`, `"El pago vence mañana."` y `"El pago vence en {n} días."`.

## Diseño
1. **`src/utils/validaciones.js`**: agrega `validarDiaPago(valor)`. Hace `String(valor ?? '').trim()`; si queda vacío, devuelve el mensaje de "obligatorio"; si no cumple `/^\d{1,2}$/` o está fuera de 1..31, devuelve el mensaje de rango; si es válido, devuelve `null`. Los mensajes son los textos exactos del contrato.
2. **`src/utils/validaciones.test.mjs`**: agrega casos para `"1"`, `" 31 "`, `""`, `undefined`, `"0"`, `"32"`, `"abc"` y `"5.5"`.
3. **`NewPropertyModal.jsx` y `EditPropertyModal.jsx`**:
   - Agrega `dia_pago: ''` a `formData`. En Edit se precarga con `property.dia_pago != null ? String(property.dia_pago) : ''`.
   - Agrega el campo **"Día de Pago (1–31) *"** cerca del monto del arriendo, con el mismo estilo del campo de monto en cada modal: `<input type="number" name="dia_pago" min={1} max={31} step={1} inputMode="numeric" required>` y placeholder `"Ej: 5"`. Debajo, un texto de ayuda chico: "Día del mes en que se cobra el arriendo. Si el mes no tiene ese día, se usa el último."
   - En Edit, si `property.dia_pago == null`, muestra una nota ámbar: "Esta propiedad no tiene día de pago registrado: complétalo para poder guardar."
   - En `handleSubmit`, después de `validarContacto`, llama `validarDiaPago(formData.dia_pago)`; si devuelve un mensaje, `setErrorMsg` y `return`. Luego `dataToSend.append('dia_pago', String(formData.dia_pago).trim())`.
4. **`PropertyCard.jsx`**: si `property.aviso_pago` existe, muestra un **badge de pago** en la sección de datos: `💰 {aviso_pago.mensaje}`, en ámbar (`bg-amber-100 text-amber-800`), o en rojo suave si `dias_restantes === 0`. Si `aviso_pago` es `null` pero `dia_pago` existe, muestra una línea discreta: `Cobro: día {dia_pago}`.
5. **`PropertyModal.jsx`**: agrega un bloque **"💰 Pago mensual"** con el estilo de las tarjetas vecinas:
   - "Día de pago: {dia_pago}" o "Sin registrar".
   - "Próximo cobro: {formatDate(proxima_fecha_pago)}", si existe.
   - Si existe `aviso_pago`, su mensaje destacado en ámbar o rojo, como en la tarjeta.
   - Todo como texto de React, sin `dangerouslySetInnerHTML`.

## Archivos permitidos
- `frontend/src/utils/validaciones.js` y `frontend/src/utils/validaciones.test.mjs`.
- `frontend/src/components/NewPropertyModal.jsx`, `EditPropertyModal.jsx`, `PropertyCard.jsx` y `PropertyModal.jsx`.
- La sección "Reporte (OpenCode)" de **este** archivo.

## Fuera de alcance
- **Todo `backend/`**: lo hace otro worker en paralelo.
- `formatters.js`, `DateInput`, `FolderPicker`, `App.jsx`, `package.json` y las dependencias.
- Detectar pagos o la planilla. No cambies el semáforo ni el filtro "Requieren Atención".
- Los documentos `docs/*`, salvo tu sección Reporte.

## Criterios de aceptación
### (a) Los verifica OpenCode
- [ ] `node --test src/utils/validaciones.test.mjs src/utils/formatters.test.mjs` (desde `frontend/`) pasa. Pega `pass` y `fail`.
- [ ] `npm run build` (desde `frontend/`) compila sin errores. Pega la última línea.
- [ ] `grep -rn "dia_pago\|aviso_pago\|proxima_fecha_pago" src` muestra los usos en los 2 modales, la tarjeta y la ficha. Pega la salida.
- [ ] Cada componente JSX usado (`<Algo`) está importado en su archivo. Recuerda que el build no lo detecta.
- [ ] `git status --short frontend` muestra solo los archivos permitidos. Pega la salida.

### (b) Los verifica Claude
- [ ] El flujo de `FormData` contra el backend de la 6a en un servidor temporal, y la presencia de los textos en el bundle.

## Instrucciones para OpenCode
- Máximo 3 intentos por error.
- No dejar procesos largos corriendo: nada de `npm run dev` ni `uvicorn`. Ejecuta `npm` solo desde `frontend/`.
- No hacer commits.
- Si te bloqueas, para y anótalo en el Reporte.
- Completa la sección "Reporte" con evidencia: salida real de comandos, "no probado" si no pudiste verificar algo, y ningún ✅ sin evidencia. **Un Reporte vacío no se acepta.**
- Al terminar, **envía `worker_done` con el dispatchId** y el informe de cambios.

## Notas de entorno (errores repetibles)
- Windows: las rutas con espacios van siempre entre comillas.
- Envía siempre `worker_done` **con el dispatchId**.
- Copia los mensajes textualmente desde la ficha, con tildes.
- No modifiques código que no pide la ficha (estilos, colores, refactors). Si crees que hace falta, anótalo en el Reporte.
- En los atributos JSX con comillas, la barra invertida es literal.
- No dejes imports sin usar ni uses componentes sin importar.

## Reporte (OpenCode)
_(pendiente)_

## Revisión (Claude)
_(pendiente)_
